<?php
// Loaded by every endpoint: config, helpers, database, session.
declare(strict_types=1);

define('AKT_ROOT', __DIR__);

$configFile = __DIR__ . '/config.php';
if (getenv('AKT_DEV') === '1' && is_file(__DIR__ . '/config.dev.php')) {
    $configFile = __DIR__ . '/config.dev.php';
}
if (!is_file($configFile)) {
    http_response_code(503);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'Accounts are not set up on this server yet (api/config.php is missing).']);
    exit;
}
$GLOBALS['AKT_CONFIG'] = require $configFile;

require __DIR__ . '/lib/http.php';
require __DIR__ . '/lib/db.php';
require __DIR__ . '/lib/auth.php';
require __DIR__ . '/lib/guard.php';
require __DIR__ . '/lib/mail.php';
require __DIR__ . '/lib/tokens.php';
require __DIR__ . '/lib/donations.php';
require __DIR__ . '/lib/payments.php';

date_default_timezone_set('UTC');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');
header('Cache-Control: no-store');

set_exception_handler(function (Throwable $e) {
    error_log('[akt-api] ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine());
    $msg = cfg('debug') ? $e->getMessage() : 'Something went wrong on our side. Please try again.';
    json_out(['error' => $msg], 500);
});

// The CMS and the public content feed run without the donor session (they use their own, or none)
if (!defined('AKT_NO_SESSION')) start_session();
