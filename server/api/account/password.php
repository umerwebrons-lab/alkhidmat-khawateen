<?php
// POST { current, password }. Accounts without a password yet may add one without a current one.
require dirname(__DIR__) . '/_bootstrap.php';
require_method('POST');
require_csrf();
$u = require_user();
$b = body();
rate_limit('password:user:' . $u['id'], 10, 3600);

if (!empty($u['password_hash']) && !password_verify((string) ($b['current'] ?? ''), $u['password_hash'])) {
    fail('Your current password is not correct.', 422, 'current');
}
$password = (string) ($b['password'] ?? '');
check_password_strength($password);

q('UPDATE users SET password_hash = ? WHERE id = ?', [password_hash($password, PASSWORD_DEFAULT), $u['id']]);
$user = login_user((int) $u['id']); // fresh session id after a credential change
json_out(['user' => public_user($user), 'csrf' => csrf_token()]);
