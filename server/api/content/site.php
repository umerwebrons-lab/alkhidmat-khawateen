<?php
// GET: the website's content as edited in the CMS (sections that were never edited are left out, and the
// site uses the wording built into its code for them), plus the published page layouts.
// Public and read-only; no session is started.
declare(strict_types=1);
define('AKT_NO_SESSION', true);
require dirname(__DIR__) . '/_bootstrap.php';
require AKT_ROOT . '/lib/cms.php';
require_method('GET');
ensure_schema();

$payload = site_payload();
$json = json_enc($payload);
$etag = '"' . substr(hash('sha256', $json), 0, 20) . '"';
header('Cache-Control: no-cache');
header('ETag: ' . $etag);
if (trim((string) ($_SERVER['HTTP_IF_NONE_MATCH'] ?? '')) === $etag) {
    http_response_code(304);
    exit;
}
header('Content-Type: application/json; charset=utf-8');
echo '{"version":' . json_encode(trim($etag, '"')) . ',' . substr($json, 1);
