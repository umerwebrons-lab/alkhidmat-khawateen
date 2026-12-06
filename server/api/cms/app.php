<?php
// The CMS sign-in page. The site's .htaccess sends /<cms_key> here. With the right key it serves the CMS app;
// with any other value it serves the website's normal "page not found", so the CMS cannot be discovered.
declare(strict_types=1);
define('AKT_NO_SESSION', true);
require dirname(__DIR__) . '/_bootstrap.php';
require AKT_ROOT . '/lib/cms.php';

header_remove('Cache-Control');
$key = (string) ($_GET['k'] ?? '');
$app = __DIR__ . '/app.html';
if (!cms_key_matches($key) || !is_file($app)) {
    http_response_code(404);
    $site = dirname(AKT_ROOT) . '/index.html';
    if (is_file($site)) {
        header('Content-Type: text/html; charset=utf-8');
        readfile($site);
        exit;
    }
    not_found_plain();
}

header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow, noarchive');
header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'self'; img-src 'self' data: blob: https:; style-src 'self' 'unsafe-inline'; script-src 'self' https://challenges.cloudflare.com; frame-src 'self' https://challenges.cloudflare.com; connect-src 'self'; font-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
readfile($app);
