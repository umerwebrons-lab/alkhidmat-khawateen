<?php
declare(strict_types=1);

// Online card payment through Meezan Bank's e-commerce gateway (MBL EPG 1.32) on its HOSTED payment page.
// Card numbers are typed on the bank's site and never reach this server. Flow:
//   1. register.do          -> the bank returns { orderId, formUrl }
//   2. donor is sent to formUrl and pays on the bank's page
//   3. the bank sends the donor back to returnUrl (it adds ?orderId=...)
//   4. getOrderStatusExtended.do -> this server asks the bank what happened (OrderStatus 2 = paid)
// Nothing the browser says is ever trusted. Unpaid attempts are also re-checked by `php api/cms/cli.php reconcile`.
//
// TO CONNECT: set 'payments' in api/config.php (see config.sample.php): provider 'meezan', base_url
// 'https://acquiring.meezanbank.com/payment/rest', and the merchant username and password from the bank.

const BANK_STATUS_LABELS = [
    0 => 'Registered, not paid',
    1 => 'Approved, awaiting deposit',
    2 => 'Paid',
    3 => 'Authorisation reversed',
    4 => 'Refunded',
    6 => 'Declined',
];

/** Address of one bank method, e.g. gateway_url('register.do'). base_url, or the older register_url / status_url pair. */
function gateway_url(string $method): string
{
    $base = rtrim((string) cfg('payments.base_url', ''), '/');
    if ($base !== '') return $base . '/' . $method;
    return (string) cfg($method === 'register.do' ? 'payments.register_url' : 'payments.status_url', '');
}

function payments_provider(): string
{
    $p = (string) cfg('payments.provider', '');
    // A pretend gateway for local development and automated tests. It cannot be switched on on a real server.
    if ($p === 'test') return getenv('AKT_DEV') === '1' ? 'test' : '';
    if ($p !== 'meezan') return '';
    foreach (['username', 'password'] as $k) {
        if ((string) cfg("payments.$k", '') === '') return '';
    }
    // Card details and the donor travel over https only; a dev machine may point at a local mock bank
    foreach (['register.do', 'getOrderStatusExtended.do'] as $m) {
        $u = gateway_url($m);
        $local = getenv('AKT_DEV') === '1' && (bool) preg_match('#^http://(127\.0\.0\.1|localhost)[:/]#', $u);
        if (!str_starts_with($u, 'https://') && !$local) return '';
    }
    return 'meezan';
}

function payments_enabled(): bool
{
    return payments_provider() !== '';
}

/** The bank counts in the smallest unit of the currency (paisa for PKR). */
function gateway_amount(int $rupees): int
{
    return $rupees * max(1, (int) cfg('payments.amount_multiplier', 100));
}

/** Registers one order (register.do). Returns ['id' => bank order id, 'url' => hosted payment page] or null. */
function gateway_register(string $orderNo, int $rupees, string $returnUrl, string $description): ?array
{
    if (payments_provider() === 'test') return ['id' => 'TEST-' . $orderNo . '-' . $rupees, 'url' => $returnUrl];

    [$status, $res] = http_request(gateway_url('register.do'), [
        'userName' => cfg('payments.username'),
        'password' => cfg('payments.password'),
        'orderNumber' => $orderNo,                 // AN 1..32, unique per registration
        'amount' => gateway_amount($rupees),       // minor units
        'currency' => (string) cfg('payments.currency', '586'),
        'returnUrl' => $returnUrl,
        'description' => mb_substr($description, 0, 500),
        'language' => 'en',
        'sessionTimeoutSecs' => (int) cfg('payments.session_secs', 1200),
    ]);
    $d = json_decode($res, true);
    $url = (string) ($d['formUrl'] ?? '');
    $id = (string) ($d['orderId'] ?? '');
    // Only ever send a donor to an https page (a local mock bank is allowed on a dev machine)
    $okUrl = str_starts_with($url, 'https://') || (getenv('AKT_DEV') === '1' && str_starts_with($url, 'http://127.0.0.1'));
    if ($status !== 200 || $id === '' || !$okUrl || (int) ($d['errorCode'] ?? 0) !== 0) {
        error_log('[akt-pay] register failed: HTTP ' . $status . ' code ' . ($d['errorCode'] ?? '?') . ' ' . ($d['errorMessage'] ?? ''));
        return null;
    }
    return ['id' => $id, 'url' => $url];
}

/**
 * Asks the bank about an order (getOrderStatusExtended.do).
 * Returns ['state' => paid|declined|pending, 'authRef', 'bankStatus', 'card', 'message'].
 */
function gateway_status(array $payment): array
{
    $pending = ['state' => 'pending', 'authRef' => null, 'bankStatus' => null, 'card' => null, 'message' => null];
    if (payments_provider() === 'test') {
        // The pretend gateway: amounts ending in 001 are declined, 002 stay pending, everything else is paid
        $end = (int) $payment['amount'] % 1000;
        $state = $end === 1 ? 'declined' : ($end === 2 ? 'pending' : 'paid');
        return ['state' => $state, 'authRef' => $state === 'paid' ? 'TEST-AUTH' : null, 'bankStatus' => $state === 'paid' ? 2 : ($state === 'declined' ? 6 : 0),
            'card' => $state === 'paid' ? '400001**0050' : null, 'message' => $state === 'declined' ? 'Test decline' : null];
    }
    [$status, $res] = http_request(gateway_url('getOrderStatusExtended.do'), [
        'userName' => cfg('payments.username'),
        'password' => cfg('payments.password'),
        'orderId' => (string) $payment['gateway_id'],
        'language' => 'en',
    ]);
    $d = json_decode($res, true);
    if (!is_array($d)) $d = [];
    $d = array_change_key_case($d, CASE_LOWER); // the bank's methods differ in key case (OrderStatus / orderStatus)
    $err = (string) ($d['errorcode'] ?? '0');
    if ($status !== 200 || !$d || $err !== '0') {
        error_log('[akt-pay] status failed for ' . $payment['order_no'] . ': HTTP ' . $status . ' code ' . ($err ?: '?'));
        return $pending;
    }
    $code = (int) ($d['orderstatus'] ?? -1);
    $card = array_change_key_case((array) ($d['cardauthinfo'] ?? []), CASE_LOWER);
    $info = [
        'bankStatus' => $code >= 0 ? $code : null,
        'card' => mb_substr((string) ($card['pan'] ?? ''), 0, 24) ?: null,
        'message' => mb_substr((string) ($d['actioncodedescription'] ?? ''), 0, 190) ?: null,
    ];
    if ($code === 2) {
        // "Paid" only counts when it is for this order, this amount and this currency
        $ok = (string) ($d['ordernumber'] ?? '') === $payment['order_no']
            && (int) ($d['amount'] ?? 0) === gateway_amount((int) $payment['amount'])
            && (string) ($d['currency'] ?? '') === (string) cfg('payments.currency', '586');
        if (!$ok) {
            error_log('[akt-pay] REVIEW NEEDED: bank reports paid but details differ for ' . $payment['order_no']);
            return ['state' => 'pending', 'authRef' => null] + $info;
        }
        $ref = (string) ($card['approvalcode'] ?? '') ?: (string) ($d['authrefnum'] ?? '');
        return ['state' => 'paid', 'authRef' => mb_substr($ref, 0, 80) ?: null] + $info;
    }
    // 3 reversed, 4 refunded, 6 declined
    if (in_array($code, [3, 4, 6], true)) return ['state' => 'declined', 'authRef' => null] + $info;
    return ['state' => 'pending', 'authRef' => null] + $info;
}

/** Creates a new payment attempt for a donation. Returns [url, token] with url null if the bank refused. */
function payment_start(array $donation): array
{
    ensure_schema();
    $n = (int) one('SELECT COUNT(*) AS n FROM payments WHERE donation_id = ?', [$donation['id']])['n'] + 1;
    $orderNo = $donation['ref'] . '-' . $n;
    $token = bin2hex(random_bytes(24));
    $id = insert('payments', [
        'donation_id' => (int) $donation['id'],
        'order_no' => $orderNo,
        'token_hash' => hash('sha256', $token),
        'amount' => (int) $donation['amount'],
        'status' => 'created',
        'created_at' => now(),
        'updated_at' => now(),
    ]);
    // No query string: the bank adds ?orderId=… itself, so a path keeps the address unambiguous
    $back = app_link('/donate/confirm/' . rawurlencode($donation['ref']) . '/' . $token);
    $order = gateway_register($orderNo, (int) $donation['amount'], $back, 'Donation ' . $donation['ref']);
    q('UPDATE payments SET gateway_id = ?, status = ?, updated_at = ? WHERE id = ?', [$order['id'] ?? null, $order ? 'created' : 'error', now(), $id]);
    return [$order['url'] ?? null, $token];
}

/** Checks an attempt with the bank and, once it is paid, records the donation as received (only once). */
function payment_check(array $payment): string
{
    if ($payment['status'] === 'paid') return 'paid';
    if (!$payment['gateway_id']) return 'declined';
    $res = gateway_status($payment);
    q("UPDATE payments SET bank_status = ?, card_mask = COALESCE(?, card_mask), bank_message = ? WHERE id = ? AND status <> 'paid'", [$res['bankStatus'], $res['card'], $res['message'], $payment['id']]);
    if ($res['state'] !== 'paid') {
        if ($res['state'] === 'declined') q("UPDATE payments SET status = 'declined', updated_at = ? WHERE id = ? AND status <> 'paid'", [now(), $payment['id']]);
        return $res['state'];
    }
    $claimed = q("UPDATE payments SET status = 'paid', auth_ref = ?, updated_at = ? WHERE id = ? AND status <> 'paid'", [$res['authRef'], now(), $payment['id']]);
    if ($claimed->rowCount() === 1) record_paid_donation((int) $payment['donation_id'], $res['authRef'] ?: $payment['order_no']);
    return 'paid';
}

function record_paid_donation(int $donationId, string $paymentRef): void
{
    $d = one('SELECT * FROM donations WHERE id = ?', [$donationId]);
    if (!$d || $d['status'] === 'received') {
        if ($d) {
            error_log('[akt-pay] REVIEW NEEDED: second payment received for ' . $d['ref'] . ' (' . $paymentRef . ')');
            send_mail(
                (string) cfg('mail_to'),
                "Possible double payment: {$d['ref']}",
                "The bank reports a card payment for donation {$d['ref']}, which is already marked as received.\n\n"
                . "Amount: PKR " . number_format((int) $d['amount']) . "\nBank reference of the new payment: $paymentRef\n\n"
                . "Please check both payments in the Meezan Bank merchant portal and refund the donor if they were charged twice."
            );
        }
        return;
    }
    $date = gmdate('Y-m-d', time() + 5 * 3600); // the date in Pakistan
    // Two payments finishing together could pick the same receipt number: the unique key refuses one, so retry
    for ($try = 1; ; $try++) {
        try {
            q(
                "UPDATE donations SET status = 'received', method = 'card', received_at = ?, payment_ref = ?, receipt_no = ?, updated_at = ? WHERE id = ?",
                [$date, mb_substr($paymentRef, 0, 80), $d['receipt_no'] ?: next_receipt_no($date), now(), $d['id']]
            );
            break;
        } catch (PDOException $e) {
            if ($try >= 5) throw $e;
        }
    }
    $d = one('SELECT * FROM donations WHERE id = ?', [$donationId]);
    $sum = 'PKR ' . number_format((int) $d['amount']) . " for {$d['cause_name']}";
    send_mail(
        $d['donor_email'],
        "Receipt {$d['receipt_no']}: thank you for your donation",
        "Assalam-o-Alaikum {$d['donor_name']},\n\nWe have received your card donation of $sum. JazakAllah khair.\n\n"
        . "Receipt no.: {$d['receipt_no']}\nReference: {$d['ref']}\n\n"
        . "Log in or register with this email address to download the receipt: " . app_link('/account') . mail_footer()
    );
    send_mail((string) cfg('mail_to'), "Card payment received: {$d['ref']}", "$sum\nReference: {$d['ref']}\nReceipt: {$d['receipt_no']}\nBank reference: $paymentRef");
}
