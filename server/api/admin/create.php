<?php
// POST: record a donation made at the office, by bank transfer or cheque. It is created as received
// and joins the donor's account when one exists for that (verified) email.
require dirname(__DIR__) . '/_bootstrap.php';
require_method('POST');
require_csrf();
$admin = require_admin();
$b = body();

$fields = donation_fields($b);
$name = str_in($b, 'name', 120);
$email = strtolower(str_in($b, 'email', 190));
$date = str_in($b, 'receivedAt', 10);
if (mb_strlen($name) < 2) fail("Please enter the donor's name.", 422, 'name');
if (!valid_email($email)) fail("Please enter the donor's email so they can see this in their account.", 422, 'email');
if (!valid_date($date)) fail('Please enter the date the payment arrived.', 422, 'receivedAt');

$owner = one('SELECT id FROM users WHERE email = ? AND email_verified_at IS NOT NULL', [$email]);
$id = insert('donations', $fields + [
    'user_id' => $owner ? (int) $owner['id'] : null,
    'ref' => new_ref(),
    'receipt_no' => next_receipt_no($date),
    'donor_name' => $name,
    'donor_email' => $email,
    'donor_phone' => clean_phone(str_in($b, 'phone', 30)) ?: null,
    'status' => 'received',
    'anonymous' => 0,
    'source' => 'office',
    'payment_ref' => str_in($b, 'paymentRef', 80) ?: null,
    'received_at' => $date,
    'staff_note' => str_in($b, 'staffNote', 500) ?: null,
    'created_at' => now(),
    'updated_at' => now(),
    'updated_by' => (int) $admin['id'],
]);
json_out(['donation' => public_donation(one('SELECT * FROM donations WHERE id = ?', [$id]), true)], 201);
