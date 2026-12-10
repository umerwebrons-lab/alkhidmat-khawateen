<?php
declare(strict_types=1);

const SESSION_DAYS = 30;

function start_session(): void
{
    // Sessions live in a private folder so the host's cleanup can't log donors out early.
    $dir = cfg('data_dir', AKT_ROOT . '/_data') . '/sessions';
    if (!is_dir($dir)) @mkdir($dir, 0700, true);
    protect_private_dir(dirname($dir));
    if (is_dir($dir) && is_writable($dir)) session_save_path($dir);

    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    ini_set('session.gc_maxlifetime', (string) (SESSION_DAYS * 86400));
    session_name('akt_sid');
    session_set_cookie_params([
        'lifetime' => SESSION_DAYS * 86400,
        'path' => '/',
        'secure' => $https,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));
}

/** A second lock on the data folder, in case the main .htaccess rules are ever switched off. */
function protect_private_dir(string $dir): void
{
    if (is_dir($dir) && !is_file($dir . '/.htaccess')) @file_put_contents($dir . '/.htaccess', "Require all denied\n");
}

/** Ties a session to the current password, so changing or resetting it signs out every other device. */
function password_mark(array $u): string
{
    return substr(hash('sha256', 'pw|' . ($u['password_hash'] ?? '')), 0, 32);
}

/** Google must echo this back inside its sign-in token, so a token lifted from elsewhere is refused. */
function google_nonce(): string
{
    if (empty($_SESSION['gnonce'])) $_SESSION['gnonce'] = bin2hex(random_bytes(16));
    return (string) $_SESSION['gnonce'];
}

function csrf_token(): string
{
    return (string) $_SESSION['csrf'];
}

/** Every state-changing request must echo the session's CSRF token in a header. */
function require_csrf(): void
{
    refuse_cross_site();
    $sent = (string) ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');
    if ($sent === '' || !hash_equals(csrf_token(), $sent)) {
        fail('Your session has expired. Please reload the page and try again.', 419);
    }
}

function current_user(): ?array
{
    static $user = false;
    if ($user !== false) return $user;
    $uid = (int) ($_SESSION['uid'] ?? 0);
    $user = $uid ? one('SELECT * FROM users WHERE id = ?', [$uid]) : null;
    if ($user && !hash_equals(password_mark($user), (string) ($_SESSION['pw'] ?? ''))) $user = null;
    if ($uid && !$user) unset($_SESSION['uid'], $_SESSION['pw']);
    return $user;
}

function require_user(): array
{
    $u = current_user();
    if (!$u) fail('Please log in to continue.', 401);
    return $u;
}

/** Shape sent to the browser: never includes hashes or Google IDs. */
function public_user(array $u): array
{
    return [
        'id' => (int) $u['id'],
        'name' => $u['name'],
        'email' => $u['email'],
        'phone' => $u['phone'] ?? '',
        'verified' => !empty($u['email_verified_at']),
        'hasPassword' => !empty($u['password_hash']),
        'google' => !empty($u['google_sub']),
        'createdAt' => $u['created_at'],
    ];
}

function login_user(int $uid): array
{
    session_regenerate_id(true);
    $_SESSION['uid'] = $uid;
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
    q('UPDATE users SET last_login_at = ? WHERE id = ?', [now(), $uid]);
    $u = one('SELECT * FROM users WHERE id = ?', [$uid]);
    $_SESSION['pw'] = password_mark($u);
    return $u;
}

/** Once an email is proven, donations recorded under it (as a guest or by the office) join the account. */
function mark_verified(int $uid): void
{
    $u = one('SELECT email, email_verified_at FROM users WHERE id = ?', [$uid]);
    if (!$u) return;
    if (!$u['email_verified_at']) q('UPDATE users SET email_verified_at = ? WHERE id = ?', [now(), $uid]);
    q('UPDATE donations SET user_id = ? WHERE user_id IS NULL AND LOWER(donor_email) = ?', [$uid, strtolower($u['email'])]);
}

function logout_user(): void
{
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $p = session_get_cookie_params();
        setcookie(session_name(), '', [
            'expires' => time() - 42000, 'path' => $p['path'], 'secure' => $p['secure'],
            'httponly' => $p['httponly'], 'samesite' => $p['samesite'] ?? 'Lax',
        ]);
    }
    session_destroy();
}

function check_password_strength(string $pw, string $field = 'password'): void
{
    if (mb_strlen($pw) < 8) fail('Use at least 8 characters for your password.', 422, $field);
    if (mb_strlen($pw) > 200) fail('That password is too long.', 422, $field);
    if (preg_match('/^\d+$/', $pw)) fail('Please mix letters and numbers; a password of only digits is easy to guess.', 422, $field);
}
