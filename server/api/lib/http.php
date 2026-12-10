<?php
declare(strict_types=1);

function cfg(string $key, $default = null)
{
    $v = $GLOBALS['AKT_CONFIG'];
    foreach (explode('.', $key) as $k) {
        if (!is_array($v) || !array_key_exists($k, $v)) return $default;
        $v = $v[$k];
    }
    return $v;
}

function json_out($data, int $code = 200): void
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    // API answers are data only: nothing in them may load or run, and no page may frame them
    header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

/** Stop with an error message the site can show. $field names the form field at fault. */
function fail(string $message, int $code = 400, ?string $field = null): void
{
    $out = ['error' => $message];
    if ($field) $out['field'] = $field;
    json_out($out, $code);
}

/** Browsers say where a request came from: another website may never send us a change. */
function refuse_cross_site(): void
{
    if (($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '') === 'cross-site') fail('This request came from another website and was refused.', 403);
}

function require_method(string $method): void
{
    if ($_SERVER['REQUEST_METHOD'] !== $method) {
        header('Allow: ' . $method);
        fail('Method not allowed.', 405);
    }
}

/** JSON request body as an array (max 64 KB; the CMS allows more for page layouts). */
function body(int $max = 65536): array
{
    static $data = null;
    if ($data !== null) return $data;
    $raw = file_get_contents('php://input', false, null, 0, $max) ?: '';
    $data = json_decode($raw, true);
    if (!is_array($data)) $data = [];
    return $data;
}

/** Trimmed string from the body, at most $max characters. */
function str_in(array $b, string $key, int $max = 200): string
{
    $v = $b[$key] ?? '';
    if (!is_string($v) && !is_numeric($v)) return '';
    $v = trim(preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', (string) $v) ?? '');
    return mb_substr($v, 0, $max);
}

function client_ip(): string
{
    return substr((string) ($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0'), 0, 45);
}

function now(): string
{
    return gmdate('Y-m-d H:i:s');
}

function valid_email(string $email): bool
{
    return strlen($email) <= 190 && filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
}

function clean_phone(string $phone): string
{
    return mb_substr(preg_replace('/[^0-9+\-\s()]/', '', $phone) ?? '', 0, 24);
}

/** A person's name on one line. Names go into emails, so web addresses in them are refused. */
function clean_name(string $name): string
{
    $name = trim(preg_replace('/\s+/u', ' ', $name) ?? '');
    if (preg_match('#://|www\.|<|>#i', $name)) fail('Please enter just your name, without web addresses or symbols like < >.', 422, 'name');
    return $name;
}

/** Outbound HTTP (Google, Cloudflare). Returns [status, body]. */
function http_request(string $url, ?array $postFields = null): array
{
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 10,
            CURLOPT_CONNECTTIMEOUT => 5,
        ]);
        if ($postFields !== null) {
            curl_setopt($ch, CURLOPT_POST, true);
            curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query($postFields));
        }
        $res = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        if ($res === false) error_log('[akt-api] request to ' . parse_url($url, PHP_URL_HOST) . ' failed: ' . curl_error($ch));
        curl_close($ch);
        return [$status, $res === false ? '' : (string) $res];
    }
    $opts = ['http' => ['timeout' => 10, 'ignore_errors' => true]];
    if ($postFields !== null) {
        $opts['http']['method'] = 'POST';
        $opts['http']['header'] = 'Content-Type: application/x-www-form-urlencoded';
        $opts['http']['content'] = http_build_query($postFields);
    }
    $res = @file_get_contents($url, false, stream_context_create($opts));
    $status = 0;
    foreach ($http_response_header ?? [] as $h) {
        if (preg_match('#^HTTP/\S+ (\d{3})#', $h, $m)) $status = (int) $m[1];
    }
    return [$status, $res === false ? '' : $res];
}
