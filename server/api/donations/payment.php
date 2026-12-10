<?php
// POST { ref, t, action: "status" | "retry" }: used by the confirmation page after the bank's payment page.
// The token from the return address proves the caller made this donation; no personal details are returned.
require dirname(__DIR__) . '/_bootstrap.php';
require_method('POST');
require_csrf();
$b = body();
rate_limit('pay-check:ip:' . client_ip(), 120, 3600);

$ref = str_in($b, 'ref', 24);
$token = str_in($b, 't', 64);
if (!payments_enabled() || !preg_match('/^[a-f0-9]{48}$/', $token)) fail('That payment was not found.', 404);
ensure_schema();
$p = one('SELECT * FROM payments WHERE token_hash = ?', [hash('sha256', $token)]);
$d = $p ? one('SELECT * FROM donations WHERE id = ?', [$p['donation_id']]) : null;
if (!$d || $d['ref'] !== $ref) fail('That payment was not found.', 404);

$state = $d['status'] === 'received' ? 'paid' : payment_check($p);
$payUrl = null;
$newToken = null;
if (($b['action'] ?? '') === 'retry' && $state !== 'paid') {
    if ($d['status'] !== 'pledged') fail('This donation can no longer be paid online. Please start a new one.', 409);
    rate_limit('pay-retry:' . $d['id'], 5, 3600);
    // An earlier attempt may have gone through: ask about all of them before taking money again
    foreach (all('SELECT * FROM payments WHERE donation_id = ?', [$d['id']]) as $old) {
        if (payment_check($old) === 'paid') { $state = 'paid'; break; }
    }
    if ($state !== 'paid') {
        [$payUrl, $newToken] = payment_start($d);
        if (!$payUrl) fail('The bank could not open the payment page just now. Please try again in a few minutes.', 502);
    }
}
$d = one('SELECT * FROM donations WHERE id = ?', [$d['id']]);
json_out([
    'ref' => $d['ref'],
    'amount' => (int) $d['amount'],
    'cause' => $d['cause_name'],
    'gift' => $d['gift_label'],
    'state' => $d['status'] === 'received' ? 'paid' : $state,
    'receiptNo' => $d['status'] === 'received' ? $d['receipt_no'] : null,
    'payUrl' => $payUrl,
    'token' => $newToken,
]);
