<?php
// POST: a pledge from the donate form (guests and logged-in donors). Nothing is charged here.
require dirname(__DIR__) . '/_bootstrap.php';
require_method('POST');
require_csrf();
$b = body();
spam_guard($b, 'donate', 12);

$fields = donation_fields($b);
if ($fields['method'] === 'cash' || $fields['method'] === 'cheque') fail('Please choose a payment method.', 422, 'method');

$user = current_user();
$name = str_in($b, 'name', 120) ?: ($user['name'] ?? '');
$email = strtolower(str_in($b, 'email', 190)) ?: ($user['email'] ?? '');
$phone = clean_phone(str_in($b, 'phone', 30)) ?: ($user['phone'] ?? '');
if (mb_strlen($name) < 2) fail('Please enter your full name.', 422, 'name');
if (!valid_email($email)) fail('Please enter a valid email address.', 422, 'email');

$id = insert('donations', $fields + [
    // A pledge joins an account only when it is made while logged in; guest pledges join later,
    // once the owner of the email address verifies it.
    'user_id' => $user ? (int) $user['id'] : null,
    'ref' => new_ref(),
    'donor_name' => $name,
    'donor_email' => $email,
    'donor_phone' => $phone ?: null,
    'status' => 'pledged',
    'anonymous' => empty($b['anonymous']) ? 0 : 1,
    'message' => str_in($b, 'message', 500) ?: null,
    'source' => 'website',
    'created_at' => now(),
    'updated_at' => now(),
]);
$d = one('SELECT * FROM donations WHERE id = ?', [$id]);

send_mail(
    (string) cfg('mail_to'),
    "New pledge {$d['ref']}: PKR " . number_format((int) $d['amount']) . " for {$d['cause_name']}",
    "A pledge was made on the website.\n\nReference: {$d['ref']}\nCause: {$d['cause_name']}"
    . ($d['gift_label'] ? "\nGift: {$d['gift_label']}" : '')
    . "\nAmount: PKR " . number_format((int) $d['amount'])
    . "\nMethod: " . PAY_METHODS[$d['method']]
    . "\nName: $name" . ($d['anonymous'] ? ' (wants to stay anonymous)' : '')
    . "\nEmail: $email" . ($phone ? "\nPhone: $phone" : '')
    . ($d['message'] ? "\nMessage: {$d['message']}" : '')
    . "\n\nWhen the payment arrives, mark it as received in the admin panel: " . app_link('/admin'),
    $email
);

json_out(['donation' => public_donation($d)], 201);
