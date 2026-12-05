<?php
// POST { token } from the link in the verification email.
require dirname(__DIR__) . '/_bootstrap.php';
require_method('POST');
require_csrf();
rate_limit('verify:ip:' . client_ip(), 30, 3600);

$uid = use_token(str_in(body(), 'token', 64), 'verify');
if (!$uid) fail('This link is invalid or has expired. Log in and ask for a new one.', 410);

mark_verified($uid);
$user = login_user($uid);
json_out(['user' => public_user($user), 'csrf' => csrf_token()]);
