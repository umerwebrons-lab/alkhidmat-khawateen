<?php
require dirname(__DIR__) . '/_bootstrap.php';
require_method('POST');
require_csrf();
$b = body();
spam_guard($b, 'volunteer', 6);

$name = clean_name(str_in($b, 'name', 120));
$email = strtolower(str_in($b, 'email', 190));
$phone = clean_phone(str_in($b, 'phone', 30));
$city = str_in($b, 'city', 80);
$interest = str_in($b, 'interest', 120);
$message = str_in($b, 'message', 3000);
if (mb_strlen($name) < 2) fail('Please enter your full name.', 422, 'name');
if (strlen(preg_replace('/\D/', '', $phone)) < 7) fail('Please enter a phone number we can reach you on.', 422, 'phone');
if (!valid_email($email)) fail('Please enter a valid email address.', 422, 'email');
if (preg_match_all('#https?://#i', $message) > 3) fail('Please remove some of the links and try again.', 422, 'message');

$body = "Interest: $interest\nCity: $city\n\n$message";
insert('messages', [
    'kind' => 'volunteer', 'name' => $name, 'email' => $email, 'phone' => $phone,
    'subject' => $interest, 'body' => $body, 'ip' => client_ip(), 'created_at' => now(),
]);
send_mail((string) cfg('mail_to'), "Volunteer application: $interest", "Name: $name\nPhone: $phone\nEmail: $email\n$body", $email);
json_out(['ok' => true], 201);
