<?php
require dirname(__DIR__) . '/_bootstrap.php';
require_method('POST');
require_csrf();
$b = body();
spam_guard($b, 'contact', 6);

$name = clean_name(str_in($b, 'name', 120));
$email = strtolower(str_in($b, 'email', 190));
$subject = str_in($b, 'subject', 160) ?: 'General enquiry';
$message = str_in($b, 'message', 5000);
if (mb_strlen($name) < 2) fail('Please enter your name.', 422, 'name');
if (!valid_email($email)) fail('Please enter a valid email address.', 422, 'email');
if (mb_strlen($message) < 10) fail('Please write a little more so we can help.', 422, 'message');
// Messages stuffed with links are almost always spam
if (preg_match_all('#https?://#i', $message) > 3) fail('Please remove some of the links and try again.', 422, 'message');

insert('messages', [
    'kind' => 'contact', 'name' => $name, 'email' => $email, 'phone' => null,
    'subject' => $subject, 'body' => $message, 'ip' => client_ip(), 'created_at' => now(),
]);
send_mail((string) cfg('mail_to'), "Website enquiry: $subject", "From: $name <$email>\n\n$message", $email);
json_out(['ok' => true], 201);
