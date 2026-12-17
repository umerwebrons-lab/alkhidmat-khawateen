<?php
// POST { ref }: a logged-in donor completes (or retries) the card payment of one of their own unpaid donations.
// Returns { payUrl, token } for the bank's hosted page, or { state: "paid" } if an earlier attempt already went through.
require dirname(__DIR__) . '/_bootstrap.php';
require_method('POST');
require_csrf();
$u = require_user();
$b = body();
if (!payments_enabled()) fail('Online card payment is not available right now.', 503);
ensure_schema();

$d = one('SELECT * FROM donations WHERE ref = ? AND user_id = ?', [str_in($b, 'ref', 24), $u['id']]);
if (!$d) fail('That donation was not found.', 404);
if ($d['status'] === 'received') json_out(['state' => 'paid', 'payUrl' => null, 'token' => null]);
if ($d['status'] !== 'pledged' || $d['method'] !== 'card') fail('This donation can no longer be paid online. Please start a new one.', 409);
rate_limit('pay-retry:' . $d['id'], 5, 3600);

// An earlier attempt may have gone through (the donor closed the bank page): ask about all of them first
foreach (all('SELECT * FROM payments WHERE donation_id = ?', [$d['id']]) as $old) {
    if (payment_check($old) === 'paid') json_out(['state' => 'paid', 'payUrl' => null, 'token' => null]);
}
[$url, $token] = payment_start($d);
if (!$url) fail('The bank could not open the payment page just now. Please try again in a few minutes.', 502);
json_out(['state' => 'pending', 'payUrl' => $url, 'token' => $token]);
