<?php
// POST: send the verification email again (logged-in, unverified accounts).
require dirname(__DIR__) . '/_bootstrap.php';
require_method('POST');
require_csrf();
$u = require_user();
if (!empty($u['email_verified_at'])) json_out(['ok' => true, 'already' => true]);
rate_limit('resend:user:' . $u['id'], 3, 3600, 'We have sent a few emails already. Please check your spam folder, or try again in an hour.');
send_verification($u);
json_out(['ok' => true]);
