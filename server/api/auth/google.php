<?php
// POST { credential }: the ID token from Google's sign-in button. Creates the account on first use.
require dirname(__DIR__) . '/_bootstrap.php';
require __DIR__ . '/../lib/google.php';
require_method('POST');
require_csrf();
$b = body();
rate_limit('google:ip:' . client_ip(), 30, 900);

$clientId = (string) cfg('google_client_id', '');
if ($clientId === '') fail('Google sign-in is not set up on this site yet.', 503);

$claims = verify_google_token((string) ($b['credential'] ?? ''), $clientId, null, google_nonce());
if (!$claims) fail('Google sign-in could not be confirmed. Please try again.', 401);

$email = strtolower($claims['email']);
$user = one('SELECT * FROM users WHERE google_sub = ?', [$claims['sub']])
    ?? one('SELECT * FROM users WHERE email = ?', [$email]);

if ($user) {
    if (empty($user['google_sub'])) {
        // Google is only the authority for Gmail and Workspace addresses. For others, a confirmed account
        // is not handed over on Google's word: its owner signs in with the password.
        if (!empty($user['email_verified_at']) && empty($claims['hd']) && !str_ends_with($email, '@gmail.com')) {
            fail('You already have an account with this email. Please log in with your password, or reset it.', 409);
        }
        // Linking Google to an existing account. If that account never proved its email, someone else
        // may have registered it with this address, so their password is removed.
        $wipe = empty($user['email_verified_at']);
        q(
            'UPDATE users SET google_sub = ?' . ($wipe ? ', password_hash = NULL' : '') . ' WHERE id = ?',
            [$claims['sub'], $user['id']]
        );
    }
    $uid = (int) $user['id'];
} else {
    $uid = insert('users', [
        'name' => mb_substr(trim(str_replace(['://', '<', '>'], ' ', $claims['name'])) ?: strstr($email, '@', true), 0, 120),
        'email' => $email,
        'google_sub' => $claims['sub'],
        'email_verified_at' => now(),
        'role' => 'donor',
        'created_at' => now(),
    ]);
}
mark_verified($uid); // Google has confirmed the address
$user = login_user($uid);
json_out(['user' => public_user($user), 'csrf' => csrf_token()]);
