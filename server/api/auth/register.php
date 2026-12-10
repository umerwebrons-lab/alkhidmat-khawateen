<?php
require dirname(__DIR__) . '/_bootstrap.php';
require_method('POST');
require_csrf();
$b = body();
spam_guard($b, 'register', 10);

$name = clean_name(str_in($b, 'name', 120));
$email = strtolower(str_in($b, 'email', 190));
$phone = clean_phone(str_in($b, 'phone', 30));
$password = (string) ($b['password'] ?? '');

if (mb_strlen($name) < 2) fail('Please enter your full name.', 422, 'name');
if (!valid_email($email)) fail('Please enter a valid email address.', 422, 'email');
check_password_strength($password);
if (empty($b['acceptTerms'])) fail('Please agree to the terms to create your account.', 422, 'acceptTerms');

if (one('SELECT id FROM users WHERE email = ?', [$email])) {
    fail('An account with this email already exists. Log in instead, or reset your password.', 409, 'email');
}

$uid = insert('users', [
    'name' => $name,
    'email' => $email,
    'phone' => $phone ?: null,
    'password_hash' => password_hash($password, PASSWORD_DEFAULT),
    'role' => 'donor',
    'created_at' => now(),
]);
$user = login_user($uid);
send_verification($user);

json_out(['user' => public_user($user), 'csrf' => csrf_token()], 201);
