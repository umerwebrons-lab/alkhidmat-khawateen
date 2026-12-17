<?php
// GET: the logged-in donor's donations, newest first (latest and earlier gifts alike).
// Unpaid card donations carry `payable: true` so the account page can offer "Complete payment".
require dirname(__DIR__) . '/_bootstrap.php';
require_method('GET');
$u = require_user();
ensure_schema();

$rows = all('SELECT * FROM donations WHERE user_id = ? ORDER BY created_at DESC, id DESC', [$u['id']]);
$online = payments_enabled();
$out = [];
foreach ($rows as $d) {
    $item = public_donation($d);
    $item['payable'] = $online && $d['status'] === 'pledged' && $d['method'] === 'card';
    $last = $item['payable'] ? one('SELECT status, bank_message FROM payments WHERE donation_id = ? ORDER BY id DESC LIMIT 1', [$d['id']]) : null;
    $item['paymentState'] = $last['status'] ?? null; // created | declined | error | paid
    $item['paymentNote'] = $last['bank_message'] ?? null;
    $out[] = $item;
}
json_out(['donations' => $out, 'payments' => $online]);
