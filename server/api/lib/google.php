<?php
declare(strict_types=1);

/**
 * Checks a Google Identity Services ID token with Google's tokeninfo endpoint and returns
 * ['sub','email','name'] when it is genuine, meant for this site, unexpired and the email is verified.
 * $fetch can replace the network call in tests.
 */
function verify_google_token(string $idToken, string $clientId, ?callable $fetch = null, ?string $nonce = null): ?array
{
    if ($idToken === '' || strlen($idToken) > 4096 || substr_count($idToken, '.') !== 2) return null;
    $fetch ??= fn(string $url) => http_request($url);
    [$status, $res] = $fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' . rawurlencode($idToken));
    if ($status !== 200) return null;
    $c = json_decode((string) $res, true);
    if ($nonce !== null && !hash_equals($nonce, (string) ($c['nonce'] ?? ''))) return null;
    return google_claims_ok(is_array($c) ? $c : [], $clientId);
}

function google_claims_ok(array $c, string $clientId): ?array
{
    if (($c['aud'] ?? '') !== $clientId) return null;
    if (!in_array($c['iss'] ?? '', ['accounts.google.com', 'https://accounts.google.com'], true)) return null;
    if ((int) ($c['exp'] ?? 0) < time()) return null;
    $verified = $c['email_verified'] ?? false;
    if ($verified !== true && $verified !== 'true') return null;
    if (empty($c['sub']) || !valid_email((string) ($c['email'] ?? ''))) return null;
    $out = ['sub' => (string) $c['sub'], 'email' => (string) $c['email'], 'name' => trim((string) ($c['name'] ?? ''))];
    if (!empty($c['hd'])) $out['hd'] = (string) $c['hd']; // a Google Workspace address
    return $out;
}
