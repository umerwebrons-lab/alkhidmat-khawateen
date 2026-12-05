<?php
declare(strict_types=1);

// Anti-spam layers for public forms:
//  1. honeypot: a hidden "website" field that people never fill in
//  2. timing: forms sent faster than a person can type are rejected
//  3. Cloudflare Turnstile (when configured)
//  4. rate limits per IP address (and per account/email where it matters)

function check_honeypot(array $b): void
{
    if (trim((string) ($b['website'] ?? '')) !== '') fail('Your message could not be accepted. Please try again.', 422);
}

function check_timing(array $b): void
{
    $min = (int) cfg('min_form_ms', 2500);
    $elapsed = (int) ($b['elapsedMs'] ?? 0);
    if ($elapsed > 0 && $elapsed < $min) fail('That was very quick. Please check the form and send it again.', 422);
    if ($elapsed <= 0) fail('Please reload the page and try again.', 422);
}

function turnstile_enabled(): bool
{
    return (string) cfg('turnstile.secret', '') !== '' && (string) cfg('turnstile.site_key', '') !== '';
}

function check_turnstile(array $b): void
{
    if (!turnstile_enabled()) return;
    $token = (string) ($b['turnstile'] ?? '');
    if ($token === '') fail('Please complete the security check.', 422, 'turnstile');
    [$status, $res] = http_request('https://challenges.cloudflare.com/turnstile/v0/siteverify', [
        'secret' => cfg('turnstile.secret'),
        'response' => $token,
        'remoteip' => client_ip(),
    ]);
    $data = json_decode($res, true);
    if ($status !== 200 || empty($data['success'])) {
        // Cloudflare's error codes tell a bad/expired token apart from a server that can't reach Cloudflare
        error_log('[akt-api] turnstile rejected: HTTP ' . $status . ' ' . json_encode($data['error-codes'] ?? substr((string) $res, 0, 200)));
        fail('The security check failed or expired. Please try again.', 422, 'turnstile');
    }
}

/** Count of hits in a bucket within the window. */
function rate_count(string $bucket, int $windowSec): int
{
    $since = gmdate('Y-m-d H:i:s', time() - $windowSec);
    return (int) (one('SELECT COUNT(*) AS n FROM rate_limits WHERE bucket = ? AND created_at > ?', [$bucket, $since])['n'] ?? 0);
}

function rate_hit(string $bucket): void
{
    insert('rate_limits', ['bucket' => mb_substr($bucket, 0, 190), 'created_at' => now()]);
    if (random_int(1, 50) === 1) q('DELETE FROM rate_limits WHERE created_at < ?', [gmdate('Y-m-d H:i:s', time() - 86400)]);
}

/** Refuse when the bucket is full, otherwise record this hit. */
function rate_limit(string $bucket, int $max, int $windowSec, string $message = 'Too many attempts. Please wait a few minutes and try again.'): void
{
    if (rate_count($bucket, $windowSec) >= $max) fail($message, 429);
    rate_hit($bucket);
}

/** Full check for public forms. */
function spam_guard(array $b, string $action, int $maxPerHour): void
{
    check_honeypot($b);
    check_timing($b);
    rate_limit("ip:$action:" . client_ip(), $maxPerHour * max(1, (int) cfg('rate_scale', 1)), 3600);
    check_turnstile($b);
}
