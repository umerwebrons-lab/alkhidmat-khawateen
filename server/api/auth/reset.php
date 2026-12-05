<?php
// POST { token, password } from the reset email. Proves the email, so the account becomes verified.
require dirname(__DIR__) . '/_bootstrap.php';
require_method('POST');
require_csrf();
$b = body();
rate_limit('reset-use:ip:' . client_ip(), 20, 3600);

$password = (string) ($b['password'] ?? '');
check_password_strength($password);
$uid = use_token(str_in($b, 'token', 64), 'reset');
if (!$uid) fail('This reset link is invalid or has expired. Please ask for a new one.', 410);

q('UPDATE users SET password_hash = ? WHERE id = ?', [password_hash($password, PASSWORD_DEFAULT), $uid]);
mark_verified($uid);
$user = login_user($uid);
json_out(['user' => public_user($user), 'csrf' => csrf_token()]);
