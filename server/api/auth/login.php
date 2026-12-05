<?php
require dirname(__DIR__) . '/_bootstrap.php';
require_method('POST');
require_csrf();
$b = body();
check_honeypot($b);

$email = strtolower(str_in($b, 'email', 190));
$password = (string) ($b['password'] ?? '');
if (!valid_email($email)) fail('Please enter a valid email address.', 422, 'email');
if ($password === '') fail('Please enter your password.', 422, 'password');

// Failed attempts are limited per IP and per account, so guessing passwords gets nowhere.
$ipBucket = 'login-fail:ip:' . client_ip();
$userBucket = 'login-fail:email:' . $email;
$wait = 'Too many unsuccessful attempts. Please wait 15 minutes, or reset your password.';
if (rate_count($ipBucket, 900) >= 20 || rate_count($userBucket, 900) >= 8) fail($wait, 429);

check_turnstile($b);

$user = one('SELECT * FROM users WHERE email = ?', [$email]);
if ($user && empty($user['password_hash'])) {
    fail('This account signs in with Google. Use "Continue with Google", or reset your password to add one.', 422, 'password');
}
if (!$user || !password_verify($password, $user['password_hash'])) {
    rate_hit($ipBucket);
    rate_hit($userBucket);
    fail('Email or password is incorrect.', 401, 'password');
}
if (password_needs_rehash($user['password_hash'], PASSWORD_DEFAULT)) {
    q('UPDATE users SET password_hash = ? WHERE id = ?', [password_hash($password, PASSWORD_DEFAULT), $user['id']]);
}

$user = login_user((int) $user['id']);
json_out(['user' => public_user($user), 'csrf' => csrf_token()]);
