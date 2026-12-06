<?php
declare(strict_types=1);

// Sign-in, sign-out, own password, own profile and two-step codes.

// Checked when the username does not exist, so a wrong username takes as long as a wrong password.
const CMS_DUMMY_HASH = '$2y$10$3N81g2AQt5UfjfW6KfOXYu8KA01nZlHJD/rjTag/Msi8cGPYNxISi';

function staff_warnings(array $s): array
{
    $w = [];
    if (empty($s['password_changed_at'])) {
        $w[] = ['id' => 'password', 'text' => 'You are still using the one-time password you were given. Change it now under My account.'];
    }
    if ($s['role'] === 'admin' && empty($s['totp_secret'])) {
        $w[] = ['id' => 'totp', 'text' => 'Turn on two-step sign-in under My account so a stolen password is not enough to get in.'];
    }
    return $w;
}

function act_me(): void
{
    $s = cms_staff();
    json_out([
        'staff' => $s ? public_staff($s) : null,
        'warnings' => $s ? staff_warnings($s) : [],
        'csrf' => cms_csrf(),
        'turnstile' => turnstile_enabled() ? (string) cfg('turnstile.site_key') : '',
        'idleSeconds' => CMS_IDLE_SEC,
    ]);
}

function act_login(): void
{
    $b = cms_body();
    check_honeypot($b);
    $username = strtolower(str_in($b, 'username', 60));
    $password = (string) ($b['password'] ?? '');
    if ($username === '' || $password === '') fail('Enter your username and password.', 422);

    $ipBucket = 'cms-fail:ip:' . client_ip();
    $userBucket = 'cms-fail:user:' . $username;
    $wait = 'Too many unsuccessful attempts. Please wait 15 minutes and try again.';
    if (rate_count($ipBucket, CMS_LOCK_SEC) >= CMS_IP_MAX || rate_count($userBucket, CMS_LOCK_SEC) >= CMS_LOCK_AFTER) {
        audit('login.blocked', $username, 'Refused while locked', null);
        fail($wait, 429);
    }
    check_turnstile($b);
    cms_bootstrap_admin();

    $s = one('SELECT * FROM staff WHERE username = ?', [$username]);
    $ok = password_verify($password, $s['password_hash'] ?? CMS_DUMMY_HASH) && $s && !$s['disabled'];
    if (!$ok) {
        rate_hit($ipBucket);
        rate_hit($userBucket);
        if ($s && rate_count($userBucket, CMS_LOCK_SEC) >= CMS_LOCK_AFTER) {
            q('UPDATE staff SET locked_until = ? WHERE id = ?', [gmdate('Y-m-d H:i:s', time() + CMS_LOCK_SEC), $s['id']]);
            audit('login.locked', $username, 'Locked for 15 minutes after ' . CMS_LOCK_AFTER . ' wrong passwords', (int) $s['id']);
        } else {
            audit('login.failed', $username, null, $s ? (int) $s['id'] : null);
        }
        fail('Username or password is incorrect.', 401, 'password');
    }

    if (!empty($s['totp_secret'])) {
        $code = str_in($b, 'code', 12);
        if ($code === '') json_out(['needCode' => true]);
        $step = totp_check($s['totp_secret'], $code, $s['totp_last'] !== null ? (int) $s['totp_last'] : null);
        if ($step === null) {
            rate_hit($ipBucket);
            rate_hit($userBucket);
            audit('login.badcode', $username, null, (int) $s['id']);
            fail('That code is not right. Check that the time on your phone is correct and try again.', 401, 'code');
        }
        q('UPDATE staff SET totp_last = ? WHERE id = ?', [$step, $s['id']]);
    }

    if (password_needs_rehash($s['password_hash'], PASSWORD_DEFAULT)) {
        q('UPDATE staff SET password_hash = ? WHERE id = ?', [password_hash($password, PASSWORD_DEFAULT), $s['id']]);
    }
    q('UPDATE staff SET last_login_at = ?, last_login_ip = ?, locked_until = NULL WHERE id = ?', [now(), client_ip(), $s['id']]);
    q('DELETE FROM rate_limits WHERE bucket = ?', [$userBucket]);
    $s = one('SELECT * FROM staff WHERE id = ?', [$s['id']]);
    cms_begin_session($s);
    audit('login', $username);
    json_out(['staff' => public_staff($s), 'warnings' => staff_warnings($s), 'csrf' => cms_csrf()]);
}

function act_logout(): void
{
    if (cms_staff()) audit('logout');
    cms_end_session();
    json_out(['ok' => true, 'csrf' => cms_csrf()]);
}

function act_profile(): void
{
    $s = cms_require();
    $b = cms_body();
    $name = str_in($b, 'name', 120);
    $email = strtolower(str_in($b, 'email', 190));
    if (mb_strlen($name) < 2) fail('Please enter your name.', 422, 'name');
    if ($email !== '' && !valid_email($email)) fail('Please enter a valid email address.', 422, 'email');
    q('UPDATE staff SET name = ?, email = ? WHERE id = ?', [$name, $email ?: null, $s['id']]);
    audit('profile.update');
    $s = one('SELECT * FROM staff WHERE id = ?', [$s['id']]);
    json_out(['staff' => public_staff($s), 'warnings' => staff_warnings($s)]);
}

function act_password(): void
{
    $s = cms_require();
    $b = cms_body();
    if (!password_verify((string) ($b['current'] ?? ''), $s['password_hash'])) {
        rate_limit('cms-pw:' . $s['id'], 10, 900);
        fail('Your current password is not right.', 422, 'current');
    }
    $new = (string) ($b['password'] ?? '');
    check_staff_password($new, $s['username']);
    if (password_verify($new, $s['password_hash'])) fail('Choose a password different from the current one.', 422, 'password');
    $changed = now();
    q('UPDATE staff SET password_hash = ?, password_changed_at = ? WHERE id = ?', [password_hash($new, PASSWORD_DEFAULT), $changed, $s['id']]);
    $_SESSION['pw'] = $changed; // keep this session, end all others
    audit('password.change');
    $s = one('SELECT * FROM staff WHERE id = ?', [$s['id']]);
    json_out(['staff' => public_staff($s), 'warnings' => staff_warnings($s)]);
}

function act_totp_setup(): void
{
    $s = cms_require();
    $secret = base32_encode_bytes(random_bytes(20));
    $_SESSION['totp_pending'] = $secret;
    $issuer = 'Alkhidmat Khawateen CMS';
    $uri = 'otpauth://totp/' . rawurlencode($issuer . ':' . $s['username']) . '?secret=' . $secret . '&issuer=' . rawurlencode($issuer);
    json_out(['secret' => trim(chunk_split($secret, 4, ' ')), 'uri' => $uri]);
}

function act_totp_enable(): void
{
    $s = cms_require();
    $b = cms_body();
    $secret = (string) ($_SESSION['totp_pending'] ?? '');
    if ($secret === '') fail('Start the set-up again.', 422);
    $step = totp_check($secret, str_in($b, 'code', 12));
    if ($step === null) fail('That code is not right. Check that the time on your phone is correct and try again.', 422, 'code');
    q('UPDATE staff SET totp_secret = ?, totp_last = ? WHERE id = ?', [$secret, $step, $s['id']]);
    unset($_SESSION['totp_pending']);
    audit('totp.enable');
    $s = one('SELECT * FROM staff WHERE id = ?', [$s['id']]);
    json_out(['staff' => public_staff($s), 'warnings' => staff_warnings($s)]);
}

function act_totp_disable(): void
{
    $s = cms_require();
    $b = cms_body();
    if (!password_verify((string) ($b['password'] ?? ''), $s['password_hash'])) {
        rate_limit('cms-pw:' . $s['id'], 10, 900);
        fail('Your password is not right.', 422, 'password');
    }
    q('UPDATE staff SET totp_secret = NULL, totp_last = NULL WHERE id = ?', [$s['id']]);
    audit('totp.disable');
    $s = one('SELECT * FROM staff WHERE id = ?', [$s['id']]);
    json_out(['staff' => public_staff($s), 'warnings' => staff_warnings($s)]);
}
