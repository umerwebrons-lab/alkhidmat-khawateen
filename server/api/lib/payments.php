<?php
declare(strict_types=1);

// Online card payment through the bank's HOSTED page. Card numbers are typed on the bank's site and never
// reach this server. Flow: register the order with the bank -> send the donor to the bank's page -> the donor
// comes back -> this server asks the bank what happened. Nothing the browser says is ever trusted.
//
// TO CONNECT MEEZAN BANK: fill 'payments' in api/config.php with the values from the bank's merchant pack.
// The two functions gateway_register() and gateway_status() are the only places that talk to the bank.
// Their field names follow the register-order / order-status style of the bank's gateway as used by public
// integrations; CHECK THEM AGAINST THE BANK'S DOCUMENT AND TEST IN ITS SANDBOX before taking real money.

function payments_provider(): string
{
    $p = (string) cfg('payments.provider', '');
    // A pretend gateway for local development and automated tests. It cannot be switched on on a real server.
    if ($p === 'test') return getenv('AKT_DEV') === '1' ? 'test' : '';
    if ($p !== 'meezan') return '';
    foreach (['register_url', 'status_url', 'username', 'password'] as $k) {
        if ((string) cfg("payments.$k", '') === '') return '';
    }
    foreach (['register_url', 'status_url'] as $k) {
        if (!str_starts_with((string) cfg("payments.$k"), 'https://')) return '';
    }
    return 'meezan';
}

function payments_enabled(): bool
{
    return payments_provider() !== '';
}

/** The bank counts in the smallest unit of the currency (paisa) unless the merchant pack says otherwise. */
function gateway_amount(int $rupees): int
{
    return $rupees * max(1, (int) cfg('payments.amount_multiplier', 100));
}

/** Registers one order. Returns ['id' => bank order id, 'url' => hosted payment page] or null. */
function gateway_register(string $orderNo, int $rupees, string $returnUrl, string $description): ?array
{
    if (payments_provider() === 'test') return ['id' => 'TEST-' . $orderNo . '-' . $rupees, 'url' => $returnUrl];

    [$status, $res] = http_request((string) cfg('payments.register_url'), [
        'userName' => cfg('payments.username'),
        'password' => cfg('payments.password'),
        'orderNumber' => $orderNo,
        'amount' => gateway_amount($rupees),
        'currency' => (string) cfg('payments.currency', '586'),
        'returnUrl' => $returnUrl,
        'failUrl' => $returnUrl,
        'description' => mb_substr($description, 0, 99),
        'language' => 'en',
    ]);
    $d = json_decode($res, true);
    $url = (string) ($d['formUrl'] ?? '');
    $id = (string) ($d['orderId'] ?? '');
    // Only ever send a donor to an https page
    if ($status !== 200 || $id === '' || !str_starts_with($url, 'https://')) {
        error_log('[akt-pay] register failed: HTTP ' . $status . ' code ' . ($d['errorCode'] ?? '?') . ' ' . ($d['errorMessage'] ?? ''));
        return null;
    }
    return ['id' => $id, 'url' => $url];
}

/** Asks the bank about an order. Returns ['state' => paid|declined|pending, 'authRef' => ?string]. */
function gateway_status(array $payment): array
{
    $pending = ['state' => 'pending', 'authRef' => null];
    if (payments_provider() === 'test') {
        // The pretend gateway: amounts ending in 001 are declined, 002 stay pending, everything else is paid
        $end = (int) $payment['amount'] % 1000;
        return ['state' => $end === 1 ? 'declined' : ($end === 2 ? 'pending' : 'paid'), 'authRef' => $end === 1 || $end === 2 ? null : 'TEST-AUTH'];
    }
    [$status, $res] = http_request((string) cfg('payments.status_url'), [
        'userName' => cfg('payments.username'),
        'password' => cfg('payments.password'),
        'orderId' => (string) $payment['gateway_id'],
        'language' => 'en',
    ]);
    $d = json_decode($res, true);
    if ($status !== 200 || !is_array($d) || (string) ($d['errorCode'] ?? '0') !== '0') {
        error_log('[akt-pay] status failed for ' . $payment['order_no'] . ': HTTP ' . $status . ' code ' . ($d['errorCode'] ?? '?'));
        return $pending;
    }
    $code = (int) ($d['orderStatus'] ?? -1);
    if ($code === 2) {
        // "Paid" only counts when it is for this order, this amount and this currency
        $ok = (string) ($d['orderNumber'] ?? '') === $payment['order_no']
            && (int) ($d['amount'] ?? 0) === gateway_amount((int) $payment['amount'])
            && (string) ($d['currency'] ?? '') === (string) cfg('payments.currency', '586');
        if (!$ok) {
            error_log('[akt-pay] REVIEW NEEDED: bank reports paid but details differ for ' . $payment['order_no']);
            return $pending;
        }
        return ['state' => 'paid', 'authRef' => mb_substr((string) ($d['authRefNum'] ?? ''), 0, 80) ?: null];
    }
    // 3 reversed, 4 refunded, 6 declined
    if (in_array($code, [3, 4, 6], true)) return ['state' => 'declined', 'authRef' => null];
    return $pending;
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
    $back = app_link('/donate/confirm?ref=' . rawurlencode($donation['ref']) . '&t=' . $token);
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
        if ($d) error_log('[akt-pay] REVIEW NEEDED: second payment received for ' . $d['ref'] . ' (' . $paymentRef . ')');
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
