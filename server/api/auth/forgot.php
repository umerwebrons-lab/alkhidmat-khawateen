<?php
// POST { email }: always answers the same way, so it can't be used to discover who has an account.
require dirname(__DIR__) . '/_bootstrap.php';
require_method('POST');
require_csrf();
$b = body();
spam_guard($b, 'forgot', 6);

$email = strtolower(str_in($b, 'email', 190));
if (!valid_email($email)) fail('Please enter a valid email address.', 422, 'email');

$user = one('SELECT * FROM users WHERE email = ?', [$email]);
if ($user && rate_count('reset:email:' . $email, 3600) < 3) {
    rate_hit('reset:email:' . $email);
    send_reset($user);
}
json_out(['ok' => true]);
