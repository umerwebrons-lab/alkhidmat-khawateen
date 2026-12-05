<?php
// POST { id, action: receive | cancel | reopen, receivedAt?, method?, paymentRef?, staffNote? }
require dirname(__DIR__) . '/_bootstrap.php';
require_method('POST');
require_csrf();
$admin = require_admin();
$b = body();

$d = one('SELECT * FROM donations WHERE id = ?', [(int) ($b['id'] ?? 0)]);
if (!$d) fail('Donation not found.', 404);
$action = (string) ($b['action'] ?? '');
$note = str_in($b, 'staffNote', 500);
$set = ['updated_at' => now(), 'updated_by' => (int) $admin['id']];
if ($note !== '') $set['staff_note'] = $note;

if ($action === 'receive') {
    $date = str_in($b, 'receivedAt', 10);
    if (!valid_date($date)) fail('Please enter the date the payment arrived.', 422, 'receivedAt');
    $method = str_in($b, 'method', 20) ?: $d['method'];
    if (!isset(PAY_METHODS[$method])) fail('Please choose how it was paid.', 422, 'method');
    $set += [
        'status' => 'received',
        'received_at' => $date,
        'method' => $method,
        'payment_ref' => str_in($b, 'paymentRef', 80) ?: null,
        // A receipt number is issued once and kept, even if the record is reopened later
        'receipt_no' => $d['receipt_no'] ?: next_receipt_no($date),
    ];
} elseif ($action === 'cancel') {
    $set['status'] = 'cancelled';
} elseif ($action === 'reopen') {
    $set['status'] = 'pledged';
} else {
    fail('Unknown action.', 422);
}

$cols = implode(', ', array_map(fn($k) => "$k = ?", array_keys($set)));
q("UPDATE donations SET $cols WHERE id = ?", [...array_values($set), $d['id']]);
$d = one('SELECT * FROM donations WHERE id = ?', [$d['id']]);

if ($action === 'receive' && !empty($b['notify'])) {
    send_mail(
        $d['donor_email'],
        "Receipt {$d['receipt_no']}: thank you for your donation",
        "Assalam-o-Alaikum {$d['donor_name']},\n\nWe have received your donation of PKR " . number_format((int) $d['amount'])
        . " for {$d['cause_name']}. JazakAllah khair.\n\nReceipt no.: {$d['receipt_no']}\nReference: {$d['ref']}\n\n"
        . "Download your receipt any time from your account: " . app_link('/account')
        . "\n(Log in or register with this email address to see it.)" . mail_footer()
    );
}
json_out(['donation' => public_donation($d, true)]);
