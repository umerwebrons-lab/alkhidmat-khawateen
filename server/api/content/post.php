<?php
// GET ?slug=<post>: one published blog post with its full text, plus the posts before and after it.
// Public and read-only; drafts, scheduled posts and the trash are never served here.
declare(strict_types=1);
define('AKT_NO_SESSION', true);
require dirname(__DIR__) . '/_bootstrap.php';
require AKT_ROOT . '/lib/cms.php';
require_method('GET');
ensure_schema();

$slug = (string) ($_GET['slug'] ?? '');
if (!valid_slug($slug)) fail('That story was not found.', 404);
$now = now();
$p = one('SELECT * FROM posts WHERE slug = ? AND ' . POST_LIVE_SQL, [$slug, $now]);
if (!$p) fail('That story was not found.', 404);

$link = fn($r) => $r ? ['slug' => $r['slug'], 'title' => $r['title']] : null;
// "Newer" and "older" follow the order of the list on the site (newest first)
$newer = one('SELECT slug, title FROM posts WHERE ' . POST_LIVE_SQL . ' AND (publish_at > ? OR (publish_at = ? AND id > ?)) ORDER BY publish_at ASC, id ASC LIMIT 1',
    [$now, $p['publish_at'], $p['publish_at'], $p['id']]);
$older = one('SELECT slug, title FROM posts WHERE ' . POST_LIVE_SQL . ' AND (publish_at < ? OR (publish_at = ? AND id < ?)) ORDER BY publish_at DESC, id DESC LIMIT 1',
    [$now, $p['publish_at'], $p['publish_at'], $p['id']]);

$seo = json_dec($p['seo']);
$out = post_summary($p) + [
    'body' => (string) $p['body'],
    'seo' => is_array($seo) ? $seo : new stdClass(),
    'updatedAt' => $p['updated_at'],
    'newer' => $link($newer),
    'older' => $link($older),
];
$json = json_enc(['post' => $out]);
$etag = '"' . substr(hash('sha256', $json), 0, 20) . '"';
header('Cache-Control: no-cache');
header('ETag: ' . $etag);
if (trim((string) ($_SERVER['HTTP_IF_NONE_MATCH'] ?? '')) === $etag) {
    http_response_code(304);
    exit;
}
header('Content-Type: application/json; charset=utf-8');
echo $json;
