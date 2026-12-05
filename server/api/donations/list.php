<?php
// GET: the logged-in donor's donations, newest first.
require dirname(__DIR__) . '/_bootstrap.php';
require_method('GET');
$u = require_user();

$rows = all('SELECT * FROM donations WHERE user_id = ? ORDER BY created_at DESC, id DESC', [$u['id']]);
json_out(['donations' => array_map('public_donation', $rows)]);
