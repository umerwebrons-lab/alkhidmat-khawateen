<?php
// GET: who is logged in, the CSRF token, and the public sign-in settings.
require dirname(__DIR__) . '/_bootstrap.php';
require_method('GET');

$u = current_user();
json_out([
    'user' => $u ? public_user($u) : null,
    'csrf' => csrf_token(),
    'config' => [
        'googleClientId' => (string) cfg('google_client_id', ''),
        'turnstileSiteKey' => turnstile_enabled() ? (string) cfg('turnstile.site_key') : '',
        'googleNonce' => google_nonce(),
        'payments' => payments_enabled(),
    ],
]);
