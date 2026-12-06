<?php
declare(strict_types=1);

// Site content (menus, programmes, appeals, causes and prices, news ...) and page layouts.

function staff_names(): array
{
    static $names = null;
    if ($names === null) {
        $names = [];
        foreach (all('SELECT id, name FROM staff') as $r) $names[(int) $r['id']] = $r['name'];
    }
    return $names;
}

function by_name($id): ?string
{
    return $id ? (staff_names()[(int) $id] ?? 'Former staff') : null;
}

function content_key_in(array $b): string
{
    $key = (string) ($b['key'] ?? '');
    if (!in_array($key, CONTENT_KEYS, true)) fail('Unknown content section.', 422);
    return $key;
}

function act_content_get(): void
{
    cms_require();
    $out = [];
    foreach (all('SELECT * FROM content') as $r) {
        $out[$r['ckey']] = ['data' => json_dec($r['data']), 'version' => (int) $r['version'], 'updatedAt' => $r['updated_at'], 'updatedBy' => by_name($r['updated_by'])];
    }
    json_out(['content' => $out ?: new stdClass()]);
}

function act_content_save(): void
{
    $s = cms_require();
    $b = cms_body();
    $key = content_key_in($b);
    if (!array_key_exists('data', $b)) fail('Nothing to save.', 422);
    $data = sanitize_value($b['data'], $key);
    $json = json_enc($data);
    $row = one('SELECT * FROM content WHERE ckey = ?', [$key]);
    $expected = (int) ($b['version'] ?? 0);
    $current = $row ? (int) $row['version'] : 0;
    if ($expected !== $current) {
        fail('Someone else saved this section while you were editing. Reload to see their changes, then make yours again.', 409);
    }
    if ($row) {
        if ($row['data'] === $json) json_out(['version' => $current, 'data' => $data, 'unchanged' => true]);
        save_revision('content', $key, $row['data']);
        q('UPDATE content SET data = ?, version = version + 1, updated_at = ?, updated_by = ? WHERE ckey = ?', [$json, now(), $s['id'], $key]);
    } else {
        insert('content', ['ckey' => $key, 'data' => $json, 'version' => 1, 'updated_at' => now(), 'updated_by' => $s['id']]);
    }
    audit('content.save', $key, is_array($data) && array_is_list($data) ? count($data) . ' items' : null);
    json_out(['version' => $current + 1, 'data' => $data]);
}

/** Back to the layout and wording built into the website code. */
function act_content_reset(): void
{
    cms_require();
    $key = content_key_in(cms_body());
    $row = one('SELECT * FROM content WHERE ckey = ?', [$key]);
    if ($row) {
        save_revision('content', $key, $row['data'], 'Before reset to built-in');
        q('DELETE FROM content WHERE ckey = ?', [$key]);
        audit('content.reset', $key);
    }
    json_out(['version' => 0]);
}

function act_revisions(): void
{
    cms_require();
    $kind = (string) ($_GET['kind'] ?? 'content');
    $ref = (string) ($_GET['ref'] ?? '');
    if (!in_array($kind, ['content', 'page', 'post'], true) || $ref === '') fail('Unknown item.', 422);
    $rows = all('SELECT id, note, created_at, created_by, LENGTH(data) AS size FROM revisions WHERE kind = ? AND ref = ? ORDER BY id DESC LIMIT 60', [$kind, $ref]);
    json_out(['revisions' => array_map(fn($r) => [
        'id' => (int) $r['id'], 'note' => $r['note'], 'createdAt' => $r['created_at'], 'by' => by_name($r['created_by']), 'size' => (int) $r['size'],
    ], $rows)]);
}

function act_revision_get(): void
{
    cms_require();
    $r = one('SELECT * FROM revisions WHERE id = ?', [(int) ($_GET['id'] ?? 0)]);
    if (!$r) fail('That version no longer exists.', 404);
    json_out(['revision' => ['id' => (int) $r['id'], 'kind' => $r['kind'], 'ref' => $r['ref'], 'data' => json_dec($r['data']), 'createdAt' => $r['created_at']]]);
}

/** Content: the old version goes live again. Pages: it becomes the draft (publish to make it live). */
function act_revision_restore(): void
{
    $s = cms_require();
    $r = one('SELECT * FROM revisions WHERE id = ?', [(int) (cms_body()['id'] ?? 0)]);
    if (!$r) fail('That version no longer exists.', 404);
    // Post versions are loaded into the post editor and saved from there
    if (!in_array($r['kind'], ['content', 'page'], true)) fail('Open the item and load the earlier version there.', 422);
    if ($r['kind'] === 'content') {
        $row = one('SELECT * FROM content WHERE ckey = ?', [$r['ref']]);
        if ($row) {
            save_revision('content', $r['ref'], $row['data'], 'Before restoring an earlier version');
            q('UPDATE content SET data = ?, version = version + 1, updated_at = ?, updated_by = ? WHERE ckey = ?', [$r['data'], now(), $s['id'], $r['ref']]);
        } else {
            insert('content', ['ckey' => $r['ref'], 'data' => $r['data'], 'version' => 1, 'updated_at' => now(), 'updated_by' => $s['id']]);
        }
        audit('content.restore', $r['ref'], 'Version from ' . $r['created_at']);
        $row = one('SELECT * FROM content WHERE ckey = ?', [$r['ref']]);
        json_out(['key' => $r['ref'], 'data' => json_dec($row['data']), 'version' => (int) $row['version']]);
    }
    $page = one('SELECT * FROM pages WHERE id = ?', [(int) $r['ref']]);
    if (!$page) fail('That page no longer exists.', 404);
    q('UPDATE pages SET draft = ?, version = version + 1, updated_at = ?, updated_by = ? WHERE id = ?', [$r['data'], now(), $s['id'], $page['id']]);
    audit('page.restore', $page['slug'], 'Draft set to version from ' . $r['created_at']);
    json_out(['page' => page_out(one('SELECT * FROM pages WHERE id = ?', [$page['id']]), true)]);
}

// ------------------------------------------------------------------------------------------------
// Pages
// ------------------------------------------------------------------------------------------------

function page_out(array $p, bool $full = false): array
{
    $out = [
        'id' => (int) $p['id'],
        'slug' => $p['slug'],
        'title' => $p['title'],
        'kind' => $p['kind'],
        'status' => $p['status'],
        'changed' => $p['status'] !== 'published' || $p['draft'] !== $p['published'],
        'version' => (int) $p['version'],
        'updatedAt' => $p['updated_at'],
        'updatedBy' => by_name($p['updated_by']),
        'publishedAt' => $p['published_at'],
    ];
    if ($full) {
        $out['draft'] = json_dec($p['draft']);
        $out['seo'] = json_dec($p['seo']) ?: new stdClass();
        $out['hasPublished'] = $p['published'] !== null;
    }
    return $out;
}

function find_page(): array
{
    $id = (int) ($_GET['id'] ?? cms_body()['id'] ?? 0);
    $p = $id ? one('SELECT * FROM pages WHERE id = ?', [$id]) : null;
    if (!$p) fail('That page no longer exists.', 404);
    return $p;
}

function act_pages_list(): void
{
    cms_require();
    json_out(['pages' => array_map('page_out', all('SELECT * FROM pages ORDER BY kind, title'))]);
}

function act_pages_get(): void
{
    cms_require();
    json_out(['page' => page_out(find_page(), true)]);
}

function check_doc($doc): array
{
    if (!is_array($doc) || !isset($doc['blocks']) || !is_array($doc['blocks'])) fail('The page layout is not valid.', 422);
    return sanitize_value($doc, 'doc');
}

function check_page_slug(string $slug, string $kind, int $exceptId = 0): void
{
    if ($kind === 'core') {
        if (!in_array($slug, CORE_PAGES, true)) fail('Unknown built-in page.', 422);
    } else {
        if (!valid_slug($slug)) fail('Use lower-case letters, numbers and hyphens for the address, e.g. ramadan-2027.', 422, 'slug');
        if (in_array($slug, RESERVED_SLUGS, true) || in_array($slug, CORE_PAGES, true)) fail('That address is already used by the website. Choose another.', 422, 'slug');
    }
    $other = one('SELECT id FROM pages WHERE slug = ? AND id <> ?', [$slug, $exceptId]);
    if ($other) fail('Another page already uses that address.', 422, 'slug');
}

/** Create (no id) or save the draft of a page. */
function act_pages_save(): void
{
    $s = cms_require();
    $b = cms_body();
    $title = str_in($b, 'title', 160);
    if (mb_strlen($title) < 2) fail('Give the page a title.', 422, 'title');
    $doc = check_doc($b['draft'] ?? null);
    $seo = sanitize_value(is_array($b['seo'] ?? null) ? $b['seo'] : [], 'seo');
    $id = (int) ($b['id'] ?? 0);
    if (!$id) {
        $kind = ($b['kind'] ?? '') === 'core' ? 'core' : 'custom';
        $slug = (string) ($b['slug'] ?? '');
        check_page_slug($slug, $kind);
        $id = insert('pages', [
            'slug' => $slug, 'title' => $title, 'kind' => $kind, 'status' => 'draft',
            'draft' => json_enc($doc), 'published' => null, 'seo' => json_enc($seo), 'version' => 1,
            'created_at' => now(), 'updated_at' => now(), 'updated_by' => $s['id'],
        ]);
        audit('page.create', $slug);
        if (!empty($b['publish'])) publish_page($id);
        json_out(['page' => page_out(one('SELECT * FROM pages WHERE id = ?', [$id]), true)], 201);
    }
    $p = one('SELECT * FROM pages WHERE id = ?', [$id]);
    if (!$p) fail('That page no longer exists.', 404);
    if ((int) ($b['version'] ?? 0) !== (int) $p['version']) {
        fail('Someone else saved this page while you were editing. Reload it to see their changes.', 409);
    }
    $slug = $p['kind'] === 'core' ? $p['slug'] : (string) ($b['slug'] ?? $p['slug']);
    if ($slug !== $p['slug']) check_page_slug($slug, $p['kind'], (int) $p['id']);
    q('UPDATE pages SET slug = ?, title = ?, draft = ?, seo = ?, version = version + 1, updated_at = ?, updated_by = ? WHERE id = ?',
        [$slug, $title, json_enc($doc), json_enc($seo), now(), $s['id'], $p['id']]);
    if (!empty($b['publish'])) publish_page((int) $p['id']);
    else audit('page.save', $slug);
    json_out(['page' => page_out(one('SELECT * FROM pages WHERE id = ?', [$p['id']]), true)]);
}

function publish_page(int $id): void
{
    $p = one('SELECT * FROM pages WHERE id = ?', [$id]);
    q("UPDATE pages SET published = draft, status = 'published', published_at = ? WHERE id = ?", [now(), $id]);
    save_revision('page', (string) $id, $p['draft'], 'Published');
    audit('page.publish', $p['slug']);
}

function act_pages_publish(): void
{
    cms_require();
    $p = find_page();
    publish_page((int) $p['id']);
    json_out(['page' => page_out(one('SELECT * FROM pages WHERE id = ?', [$p['id']]), true)]);
}

function act_pages_unpublish(): void
{
    cms_require();
    $p = find_page();
    q("UPDATE pages SET status = 'draft', published = NULL WHERE id = ?", [$p['id']]);
    audit('page.unpublish', $p['slug']);
    json_out(['page' => page_out(one('SELECT * FROM pages WHERE id = ?', [$p['id']]), true)]);
}

/** Custom pages are deleted; built-in pages go back to the layout in the website code. */
function act_pages_delete(): void
{
    cms_require();
    $p = find_page();
    save_revision('page', (string) $p['id'], $p['draft'], 'Before delete');
    q('DELETE FROM pages WHERE id = ?', [$p['id']]);
    audit($p['kind'] === 'core' ? 'page.reset' : 'page.delete', $p['slug']);
    json_out(['ok' => true]);
}

function act_pages_duplicate(): void
{
    $s = cms_require();
    $b = cms_body();
    $p = find_page();
    $slug = (string) ($b['slug'] ?? '');
    $title = str_in($b, 'title', 160) ?: $p['title'] . ' (copy)';
    check_page_slug($slug, 'custom');
    $id = insert('pages', [
        'slug' => $slug, 'title' => $title, 'kind' => 'custom', 'status' => 'draft', 'draft' => $p['draft'], 'published' => null,
        'seo' => $p['seo'], 'version' => 1, 'created_at' => now(), 'updated_at' => now(), 'updated_by' => $s['id'],
    ]);
    audit('page.duplicate', $slug, 'Copy of ' . $p['slug']);
    json_out(['page' => page_out(one('SELECT * FROM pages WHERE id = ?', [$id]), true)], 201);
}
