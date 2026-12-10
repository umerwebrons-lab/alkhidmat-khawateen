<?php
// POST { name, phone }
require dirname(__DIR__) . '/_bootstrap.php';
require_method('POST');
require_csrf();
$u = require_user();
$b = body();
rate_limit('profile:user:' . $u['id'], 30, 3600);

$name = clean_name(str_in($b, 'name', 120));
$phone = clean_phone(str_in($b, 'phone', 30));
if (mb_strlen($name) < 2) fail('Please enter your full name.', 422, 'name');

q('UPDATE users SET name = ?, phone = ? WHERE id = ?', [$name, $phone ?: null, $u['id']]);
json_out(['user' => public_user(one('SELECT * FROM users WHERE id = ?', [$u['id']]))]);
