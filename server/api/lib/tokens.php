<?php
declare(strict_types=1);

// One-time links (email verification, password reset). Only a hash is stored.

function create_token(int $uid, string $type, int $ttlSec): string
{
    $raw = bin2hex(random_bytes(32));
    q('UPDATE tokens SET used_at = ? WHERE user_id = ? AND type = ? AND used_at IS NULL', [now(), $uid, $type]);
    insert('tokens', [
        'user_id' => $uid,
        'type' => $type,
        'token_hash' => hash('sha256', $raw),
        'expires_at' => gmdate('Y-m-d H:i:s', time() + $ttlSec),
        'created_at' => now(),
    ]);
    return $raw;
}

/** Returns the user id, or null when the link is unknown, used or expired. */
function use_token(string $raw, string $type): ?int
{
    if (!preg_match('/^[a-f0-9]{64}$/', $raw)) return null;
    $t = one('SELECT * FROM tokens WHERE token_hash = ? AND type = ?', [hash('sha256', $raw), $type]);
    if (!$t || $t['used_at'] || $t['expires_at'] < now()) return null;
    q('UPDATE tokens SET used_at = ? WHERE id = ?', [now(), $t['id']]);
    return (int) $t['user_id'];
}

function send_verification(array $user): void
{
    $raw = create_token((int) $user['id'], 'verify', 3 * 86400);
    send_mail(
        $user['email'],
        'Confirm your email for Alkhidmat Khawateen',
        "Assalam-o-Alaikum {$user['name']},\n\nPlease confirm your email address to see every donation recorded under it:\n\n"
        . app_link('/verify-email?token=' . $raw)
        . "\n\nThe link works for 3 days. If you did not create an account, you can ignore this email."
        . mail_footer()
    );
}

function send_reset(array $user): void
{
    $raw = create_token((int) $user['id'], 'reset', 3600);
    send_mail(
        $user['email'],
        'Reset your Alkhidmat Khawateen password',
        "Assalam-o-Alaikum {$user['name']},\n\nUse this link to choose a new password:\n\n"
        . app_link('/reset-password?token=' . $raw)
        . "\n\nThe link works for 1 hour. If you did not ask for this, ignore this email; your password stays the same."
        . mail_footer()
    );
}
