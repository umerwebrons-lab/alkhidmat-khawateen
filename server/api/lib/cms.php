<?php
declare(strict_types=1);

// Website CMS: the secret-link gate, staff sessions, login protection, two-step codes,
// the content sanitiser and the activity log. Endpoints live in lib/cms/*.php and are
// reached only through api/cms/api.php.

const CMS_IDLE_SEC = 7200;        // signed out after 2 hours without activity
const CMS_MAX_SEC = 43200;        // and always after 12 hours
const CMS_LOCK_AFTER = 5;         // wrong passwords before an account is locked
const CMS_LOCK_SEC = 900;         // for 15 minutes
const CMS_IP_MAX = 10;            // failed logins from one address per 15 minutes
const CMS_MIN_PASSWORD = 12;
const CMS_ROLES = ['admin', 'editor'];

/** Keys the site's content can be stored under (one per section of src/data/content.js). */
const CONTENT_KEYS = [
    'site', 'socials', 'navGroups', 'footer', 'heroSlides', 'impactStrip', 'reachStats', 'programs',
    'featuredCauses', 'appeals', 'donateCauses', 'paymentMethods', 'bankNtn', 'bankDetails', 'values',
    'timeline', 'events', 'gallery', 'getInvolved', 'faqs', 'moments',
];
/** Built-in pages (their code layout is the starting point). "home" is the page at "/". */
const CORE_PAGES = ['home', 'about', 'programs', 'appeals', 'events', 'gallery', 'volunteer', 'latest-activity', 'contact', 'donate', 'zakat'];
/** Addresses a new page may not take. */
const RESERVED_SLUGS = ['login', 'register', 'account', 'admin', 'verify-email', 'reset-password', 'forgot-password', 'api',
    'assets', 'images', 'uploads', 'fonts', '__preview', 'index', 'index.html', 'cms', 'wp-admin', 'wp-login.php',
    'news', 'blog'];

// ------------------------------------------------------------------------------------------------
// Gate: every CMS request must carry the secret key from the login link, or it gets a plain 404.
// ------------------------------------------------------------------------------------------------

function cms_key(): string
{
    $k = (string) cfg('cms_key', '');
    return preg_match('/^[A-Za-z0-9]{24,64}$/', $k) ? $k : '';
}

function cms_key_matches(string $sent): bool
{
    $key = cms_key();
    return $key !== '' && $sent !== '' && hash_equals($key, $sent);
}

function not_found_plain(): void
{
    http_response_code(404);
    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: no-store');
    echo "<!DOCTYPE html>\n<html><head><title>404 Not Found</title></head><body><h1>Not Found</h1>"
        . "<p>The requested URL was not found on this server.</p></body></html>";
    exit;
}

function cms_gate(): void
{
    if (!cms_key_matches((string) ($_SERVER['HTTP_X_CMS_KEY'] ?? ''))) not_found_plain();
    header('X-Robots-Tag: noindex, nofollow');
    header('X-Frame-Options: DENY');
    header('Referrer-Policy: no-referrer');
}

// ------------------------------------------------------------------------------------------------
// Staff session: its own cookie, scoped to /api/cms, Strict same-site, short lifetime.
// ------------------------------------------------------------------------------------------------

function cms_start(): void
{
    $dir = cfg('data_dir', AKT_ROOT . '/_data') . '/cms-sessions';
    if (!is_dir($dir)) @mkdir($dir, 0700, true);
    if (is_dir($dir) && is_writable($dir)) session_save_path($dir);
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    $path = rtrim(str_replace('\\', '/', dirname((string) ($_SERVER['SCRIPT_NAME'] ?? '/api/cms/api.php'))), '/') . '/';
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    ini_set('session.gc_maxlifetime', (string) CMS_MAX_SEC);
    session_name('akt_cms');
    session_set_cookie_params(['lifetime' => 0, 'path' => $path, 'secure' => $https, 'httponly' => true, 'samesite' => 'Strict']);
    session_start();
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));
}

function cms_csrf(): string
{
    return (string) $_SESSION['csrf'];
}

function cms_require_csrf(): void
{
    $sent = (string) ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');
    if ($sent === '' || !hash_equals(cms_csrf(), $sent)) fail('Your session has expired. Please reload the page.', 419);
}

/** The signed-in staff member, or null (expired sessions are ended here). */
function cms_staff(): ?array
{
    static $staff = false;
    if ($staff !== false) return $staff;
    $staff = null;
    $id = (int) ($_SESSION['staff_id'] ?? 0);
    if (!$id) return null;
    $now = time();
    $row = one('SELECT * FROM staff WHERE id = ?', [$id]);
    $expired = $now - (int) ($_SESSION['seen'] ?? 0) > CMS_IDLE_SEC || $now - (int) ($_SESSION['started'] ?? 0) > CMS_MAX_SEC;
    // A password change (or reset by an admin) signs out every other session of that person
    $stale = $row && (string) ($row['password_changed_at'] ?? '') !== (string) ($_SESSION['pw'] ?? '');
    if (!$row || $row['disabled'] || $expired || $stale) {
        cms_end_session();
        return null;
    }
    $_SESSION['seen'] = $now;
    $staff = $row;
    return $staff;
}

function cms_require(string $role = 'editor'): array
{
    $s = cms_staff();
    if (!$s) fail('Please sign in again.', 401);
    if ($role === 'admin' && $s['role'] !== 'admin') fail('Only administrators can do this.', 403);
    return $s;
}

function cms_begin_session(array $staff): void
{
    session_regenerate_id(true);
    $_SESSION = [
        'staff_id' => (int) $staff['id'],
        'started' => time(),
        'seen' => time(),
        'pw' => (string) ($staff['password_changed_at'] ?? ''),
        'csrf' => bin2hex(random_bytes(32)),
    ];
}

function cms_end_session(): void
{
    $_SESSION = [];
    $p = session_get_cookie_params();
    setcookie(session_name(), '', ['expires' => time() - 42000, 'path' => $p['path'], 'secure' => $p['secure'], 'httponly' => true, 'samesite' => 'Strict']);
    session_destroy();
    session_start();
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
}

function public_staff(array $s): array
{
    return [
        'id' => (int) $s['id'],
        'username' => $s['username'],
        'name' => $s['name'],
        'email' => $s['email'] ?? '',
        'role' => $s['role'],
        'totp' => !empty($s['totp_secret']),
        'disabled' => (bool) $s['disabled'],
        'locked' => !empty($s['locked_until']) && $s['locked_until'] > now(),
        'lastLoginAt' => $s['last_login_at'],
        'lastLoginIp' => $s['last_login_ip'],
        'passwordChangedAt' => $s['password_changed_at'],
        'createdAt' => $s['created_at'],
    ];
}

/** First run: the administrator named in config cms_bootstrap is created while no staff exist. */
function cms_bootstrap_admin(): void
{
    $boot = cfg('cms_bootstrap');
    if (!is_array($boot) || empty($boot['username']) || empty($boot['password_hash'])) return;
    if ((int) (one('SELECT COUNT(*) AS n FROM staff')['n'] ?? 0) > 0) return;
    insert('staff', [
        'username' => strtolower((string) $boot['username']),
        'name' => (string) ($boot['name'] ?? 'Administrator'),
        'email' => (string) ($boot['email'] ?? '') ?: null,
        'password_hash' => (string) $boot['password_hash'],
        'role' => 'admin',
        'created_at' => now(),
    ]);
    audit('staff.bootstrap', (string) $boot['username'], 'First administrator created from config', null);
}

function check_staff_password(string $pw, string $username = '', string $field = 'password'): void
{
    if (mb_strlen($pw) < CMS_MIN_PASSWORD) fail('Use at least ' . CMS_MIN_PASSWORD . ' characters.', 422, $field);
    if (mb_strlen($pw) > 200) fail('That password is too long.', 422, $field);
    $kinds = (int) preg_match('/[a-z]/', $pw) + (int) preg_match('/[A-Z]/', $pw) + (int) preg_match('/\d/', $pw) + (int) preg_match('/[^A-Za-z0-9]/', $pw);
    if ($kinds < 3) fail('Mix at least three of: lower-case, upper-case, numbers and symbols.', 422, $field);
    if ($username !== '' && stripos($pw, $username) !== false) fail('The password must not contain the username.', 422, $field);
}

// ------------------------------------------------------------------------------------------------
// Two-step sign-in codes (TOTP, RFC 6238): works with Google Authenticator, Microsoft Authenticator, etc.
// ------------------------------------------------------------------------------------------------

function base32_encode_bytes(string $bin): string
{
    $alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    $bits = '';
    foreach (str_split($bin) as $c) $bits .= str_pad(decbin(ord($c)), 8, '0', STR_PAD_LEFT);
    $out = '';
    foreach (str_split($bits, 5) as $chunk) $out .= $alpha[bindec(str_pad($chunk, 5, '0'))];
    return $out;
}

function base32_decode_str(string $s): string
{
    $alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    $bits = '';
    foreach (str_split(strtoupper(preg_replace('/[^A-Za-z2-7]/', '', $s) ?? '')) as $c) {
        $bits .= str_pad(decbin(strpos($alpha, $c)), 5, '0', STR_PAD_LEFT);
    }
    $out = '';
    foreach (str_split($bits, 8) as $byte) if (strlen($byte) === 8) $out .= chr(bindec($byte));
    return $out;
}

function totp_at(string $secret, int $counter): string
{
    $h = hash_hmac('sha1', pack('N2', 0, $counter), base32_decode_str($secret), true);
    $o = ord($h[19]) & 0xf;
    $n = ((ord($h[$o]) & 0x7f) << 24 | ord($h[$o + 1]) << 16 | ord($h[$o + 2]) << 8 | ord($h[$o + 3])) % 1000000;
    return str_pad((string) $n, 6, '0', STR_PAD_LEFT);
}

/** Returns the matching time step (to stop a code being used twice), or null. */
function totp_check(string $secret, string $code, ?int $last = null): ?int
{
    $code = preg_replace('/\D/', '', $code) ?? '';
    if (strlen($code) !== 6) return null;
    $now = intdiv(time(), 30);
    for ($i = -1; $i <= 1; $i++) {
        $step = $now + $i;
        if ($last !== null && $step <= $last) continue;
        if (hash_equals(totp_at($secret, $step), $code)) return $step;
    }
    return null;
}

// ------------------------------------------------------------------------------------------------
// Content sanitiser: every value saved from the CMS passes through here.
// ------------------------------------------------------------------------------------------------

const RICH_TAGS = ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'a', 'ul', 'ol', 'li', 'h2', 'h3', 'h4',
    'blockquote', 'span', 'sub', 'sup', 'hr', 'small', 'mark'];

function safe_url(string $u): string
{
    $probe = strtolower(preg_replace('/[\x00-\x20]+/', '', $u) ?? '');
    if (preg_match('/^(javascript|data|vbscript|file):/', $probe)) return '';
    return $u;
}

/** Blog posts may also hold photos (only from this site or https addresses) with captions. */
const POST_TAGS = ['img', 'figure', 'figcaption'];

function safe_img_src(string $u): string
{
    $u = trim($u);
    if (preg_match('#^/(?!/)[^\s"\'<>]*$#', $u) || preg_match('#^https://[^\s"\'<>]+$#i', $u)) return $u;
    return '';
}

/** Rich text: only simple formatting tags survive, links only to safe addresses. */
function sanitize_html(string $html, bool $media = false): string
{
    if (trim($html) === '') return '';
    if (!class_exists('DOMDocument')) return htmlspecialchars(strip_tags($html), ENT_QUOTES, 'UTF-8');
    $doc = new DOMDocument();
    $prev = libxml_use_internal_errors(true);
    $doc->loadHTML('<?xml encoding="utf-8"?><div id="__root">' . $html . '</div>', LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD | LIBXML_NONET);
    libxml_clear_errors();
    libxml_use_internal_errors($prev);
    $root = $doc->getElementById('__root');
    if (!$root) return '';
    $allowed = $media ? array_merge(RICH_TAGS, POST_TAGS) : RICH_TAGS;
    $clean = function (DOMNode $node) use (&$clean, $doc, $allowed): void {
        for ($i = $node->childNodes->length - 1; $i >= 0; $i--) {
            $child = $node->childNodes->item($i);
            if ($child instanceof DOMElement) {
                $tag = strtolower($child->tagName);
                if (in_array($tag, ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'textarea', 'select', 'button', 'svg', 'math', 'template', 'link', 'meta', 'base'], true)) {
                    $node->removeChild($child);
                    continue;
                }
                // Editors type new lines as <div>: keep them as paragraphs. A <p> or <div> holding blocks is unwrapped.
                if ($tag === 'div' || $tag === 'p') {
                    $hasBlocks = false;
                    foreach ($child->childNodes as $c) {
                        if ($c instanceof DOMElement && in_array(strtolower($c->tagName), ['p', 'div', 'ul', 'ol', 'h2', 'h3', 'h4', 'blockquote', 'figure', 'hr'], true)) { $hasBlocks = true; break; }
                    }
                    if ($hasBlocks) {
                        $clean($child);
                        while ($child->firstChild) $node->insertBefore($child->firstChild, $child);
                        $node->removeChild($child);
                        continue;
                    }
                    if ($tag === 'div') {
                        $p = $doc->createElement('p');
                        while ($child->firstChild) $p->appendChild($child->firstChild);
                        $node->replaceChild($p, $child);
                        $clean($p);
                        continue;
                    }
                }
                $clean($child);
                if ($tag === 'p' && !$child->hasChildNodes()) { $node->removeChild($child); continue; }
                if (!in_array($tag, $allowed, true)) {
                    while ($child->firstChild) $node->insertBefore($child->firstChild, $child);
                    $node->removeChild($child);
                    continue;
                }
                $keep = [];
                if ($tag === 'img') {
                    $src = safe_img_src($child->getAttribute('src'));
                    if ($src === '') { $node->removeChild($child); continue; }
                    $keep['src'] = $src;
                    $keep['alt'] = mb_substr(trim($child->getAttribute('alt')), 0, 200);
                    $keep['loading'] = 'lazy';
                }
                if ($tag === 'a') {
                    $href = safe_url(trim($child->getAttribute('href')));
                    if ($href !== '') $keep['href'] = $href;
                    if ($child->getAttribute('target') === '_blank') { $keep['target'] = '_blank'; $keep['rel'] = 'noopener noreferrer'; }
                }
                foreach (iterator_to_array($child->attributes) as $attr) $child->removeAttribute($attr->name);
                foreach ($keep as $k => $v) $child->setAttribute($k, $v);
            } elseif ($child instanceof DOMComment || $child instanceof DOMProcessingInstruction) {
                $node->removeChild($child);
            }
        }
    };
    $clean($root);
    $out = '';
    foreach ($root->childNodes as $c) $out .= $doc->saveHTML($c);
    return $out;
}

/** Recursively clean a JSON value from the CMS: strings trimmed of control characters, unsafe links blanked. */
function sanitize_value($v, string $key = '', int $depth = 0)
{
    if ($depth > 16) fail('That content is nested too deeply.', 422);
    if (is_array($v)) {
        $out = [];
        $isList = array_is_list($v);
        if (count($v) > 2000) fail('That list is too long.', 422);
        foreach ($v as $k => $item) {
            if (!$isList && !preg_match('/^[A-Za-z0-9_\-]{1,60}$/', (string) $k)) continue;
            $out[$k] = sanitize_value($item, $isList ? $key : (string) $k, $depth + 1);
        }
        return $out;
    }
    if (is_string($v)) {
        $v = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $v) ?? '';
        if (mb_strlen($v) > 50000) $v = mb_substr($v, 0, 50000);
        if ($key === 'html') return sanitize_html($v);
        return safe_url($v);
    }
    if (is_int($v) || is_float($v) || is_bool($v) || $v === null) return $v;
    return null;
}

// ------------------------------------------------------------------------------------------------
// Activity log and revisions
// ------------------------------------------------------------------------------------------------

function audit(string $action, ?string $target = null, ?string $detail = null, ?int $staffId = -1): void
{
    if ($staffId === -1) $staffId = isset($_SESSION['staff_id']) ? (int) $_SESSION['staff_id'] : null;
    insert('audit_log', [
        'staff_id' => $staffId,
        'action' => mb_substr($action, 0, 40),
        'target' => $target === null ? null : mb_substr($target, 0, 160),
        'detail' => $detail === null ? null : mb_substr($detail, 0, 500),
        'ip' => client_ip(),
        'created_at' => now(),
    ]);
}

const KEEP_REVISIONS = 40;

function save_revision(string $kind, string $ref, string $data, ?string $note = null): void
{
    insert('revisions', [
        'kind' => $kind, 'ref' => $ref, 'data' => $data, 'note' => $note,
        'created_at' => now(), 'created_by' => isset($_SESSION['staff_id']) ? (int) $_SESSION['staff_id'] : null,
    ]);
    $old = all('SELECT id FROM revisions WHERE kind = ? AND ref = ? ORDER BY id DESC LIMIT 1000 OFFSET ' . KEEP_REVISIONS, [$kind, $ref]);
    foreach ($old as $r) q('DELETE FROM revisions WHERE id = ?', [$r['id']]);
}

function json_enc($v): string
{
    return json_encode($v, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
}

function json_dec(?string $s)
{
    if ($s === null || $s === '') return null;
    return json_decode($s, true);
}

function valid_slug(string $slug): bool
{
    return (bool) preg_match('/^[a-z0-9](?:[a-z0-9-]{0,78}[a-z0-9])?$/', $slug);
}

/** Everything the public site needs: content overrides and published pages. */
function site_payload(): array
{
    $content = [];
    foreach (all('SELECT ckey, data FROM content') as $r) {
        if (in_array($r['ckey'], CONTENT_KEYS, true)) $content[$r['ckey']] = json_dec($r['data']);
    }
    $pages = [];
    foreach (all("SELECT slug, title, kind, seo, published FROM pages WHERE status = 'published' AND published IS NOT NULL") as $p) {
        $pages[$p['slug']] = ['title' => $p['title'], 'kind' => $p['kind'], 'seo' => json_dec($p['seo']) ?: new stdClass(), 'doc' => json_dec($p['published'])];
    }
    [$posts, $categories] = blog_public_lists();
    return ['content' => $content ?: new stdClass(), 'pages' => $pages ?: new stdClass(), 'posts' => $posts, 'categories' => $categories];
}

// ------------------------------------------------------------------------------------------------
// Blog ("Latest Activity"): shared by the CMS and the public feed
// ------------------------------------------------------------------------------------------------

const POST_STATUSES = ['draft', 'published', 'trash'];

/** Posts readers can see: published, with a publish time that has arrived. */
const POST_LIVE_SQL = "status = 'published' AND publish_at IS NOT NULL AND publish_at <= ?";

function blog_categories(): array
{
    static $cats = null;
    if ($cats === null) {
        $cats = [];
        foreach (all('SELECT * FROM post_categories ORDER BY sort, name') as $c) $cats[(int) $c['id']] = $c;
    }
    return $cats;
}

function post_reading_minutes(string $html): int
{
    $words = str_word_count(strip_tags(str_replace('<', ' <', $html)));
    return max(1, (int) ceil($words / 200));
}

/** The summary written for the post, or the opening words of its text. */
function post_excerpt(array $p): string
{
    $ex = trim((string) ($p['excerpt'] ?? ''));
    if ($ex !== '') return $ex;
    $text = trim(preg_replace('/\s+/u', ' ', html_entity_decode(strip_tags(str_replace('<', ' <', (string) $p['body'])), ENT_QUOTES | ENT_HTML5, 'UTF-8')) ?? '');
    if (mb_strlen($text) <= 180) return $text;
    $cut = mb_substr($text, 0, 180);
    return rtrim(mb_substr($cut, 0, (int) mb_strrpos($cut, ' ') ?: 180), " ,.;:") . '…';
}

function post_tags(?string $tags): array
{
    $list = json_dec($tags);
    return is_array($list) ? array_values(array_filter($list, 'is_string')) : [];
}

/** What a reader sees in lists (no body). */
function post_summary(array $p): array
{
    $cat = blog_categories()[(int) ($p['category_id'] ?? 0)] ?? null;
    return [
        'slug' => $p['slug'],
        'title' => $p['title'],
        'excerpt' => post_excerpt($p),
        'cover' => (string) ($p['cover'] ?? ''),
        'coverAlt' => (string) ($p['cover_alt'] ?? ''),
        'category' => $cat ? $cat['slug'] : '',
        'categoryName' => $cat ? $cat['name'] : '',
        'tags' => post_tags($p['tags'] ?? null),
        'author' => (string) ($p['author'] ?? ''),
        'date' => $p['publish_at'],
        'featured' => (bool) $p['featured'],
        'readMinutes' => post_reading_minutes((string) $p['body']),
    ];
}

function blog_public_lists(): array
{
    $rows = all('SELECT * FROM posts WHERE ' . POST_LIVE_SQL . ' ORDER BY publish_at DESC, id DESC LIMIT 300', [now()]);
    $posts = array_map('post_summary', $rows);
    $count = [];
    foreach ($posts as $p) if ($p['category'] !== '') $count[$p['category']] = ($count[$p['category']] ?? 0) + 1;
    $cats = [];
    foreach (blog_categories() as $c) {
        $cats[] = ['slug' => $c['slug'], 'name' => $c['name'], 'description' => (string) ($c['description'] ?? ''), 'count' => $count[$c['slug']] ?? 0];
    }
    return [$posts, $cats];
}
