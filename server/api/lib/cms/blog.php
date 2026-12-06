<?php
declare(strict_types=1);

// Blog posts ("Latest Activity" on the site) and their categories. Editors and administrators can do all of it.
// A post is a draft, published (live once its publish time arrives, so a future time schedules it) or in the
// trash. Every save keeps the previous version under revisions (kind "post").

function post_status_label(array $p): string
{
    if ($p['status'] === 'published' && $p['publish_at'] && $p['publish_at'] > now()) return 'scheduled';
    return $p['status'];
}

function post_out(array $p, bool $full = false): array
{
    $cat = blog_categories()[(int) ($p['category_id'] ?? 0)] ?? null;
    $out = [
        'id' => (int) $p['id'],
        'slug' => $p['slug'],
        'title' => $p['title'],
        'status' => post_status_label($p),
        'categoryId' => $cat ? (int) $cat['id'] : null,
        'categoryName' => $cat ? $cat['name'] : '',
        'author' => (string) ($p['author'] ?? ''),
        'cover' => (string) ($p['cover'] ?? ''),
        'featured' => (bool) $p['featured'],
        'publishAt' => $p['publish_at'],
        'updatedAt' => $p['updated_at'],
        'updatedBy' => by_name($p['updated_by']),
        'createdAt' => $p['created_at'],
        'tags' => post_tags($p['tags'] ?? null),
        'version' => (int) $p['version'],
    ];
    if ($full) {
        $seo = json_dec($p['seo']);
        $out += [
            'excerpt' => (string) ($p['excerpt'] ?? ''),
            'body' => (string) $p['body'],
            'coverAlt' => (string) ($p['cover_alt'] ?? ''),
            'seo' => is_array($seo) ? $seo : new stdClass(),
            'readMinutes' => post_reading_minutes((string) $p['body']),
        ];
    }
    return $out;
}

function find_post(): array
{
    $id = (int) ($_GET['id'] ?? cms_body()['id'] ?? 0);
    $p = $id ? one('SELECT * FROM posts WHERE id = ?', [$id]) : null;
    if (!$p) fail('That post no longer exists.', 404);
    return $p;
}

function slugify(string $s): string
{
    $s = strtolower(trim($s));
    if (function_exists('iconv')) $s = (string) @iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $s);
    $s = trim((string) preg_replace('/[^a-z0-9]+/', '-', $s), '-');
    return substr($s, 0, 70) ?: 'post';
}

function unique_post_slug(string $slug, int $exceptId = 0): string
{
    $base = $slug;
    for ($i = 2; one('SELECT id FROM posts WHERE slug = ? AND id <> ?', [$slug, $exceptId]); $i++) $slug = substr($base, 0, 74) . '-' . $i;
    return $slug;
}

/** "2027-01-05T09:30:00.000Z" (or any date PHP understands) → UTC database time; '' → null. */
function utc_time_in($v): ?string
{
    if (!is_string($v) || trim($v) === '') return null;
    $t = strtotime($v);
    if ($t === false || $t < 946684800 || $t > 4102444800) fail('That publish date is not valid.', 422, 'publishAt');
    return gmdate('Y-m-d H:i:s', $t);
}

function tags_in($v): array
{
    if (!is_array($v)) return [];
    $out = [];
    foreach ($v as $t) {
        if (!is_string($t)) continue;
        $t = trim(preg_replace('/[\x00-\x1F\x7F<>]/u', '', $t) ?? '');
        $t = mb_substr($t, 0, 40);
        if ($t !== '' && !in_array(mb_strtolower($t), array_map('mb_strtolower', $out), true)) $out[] = $t;
        if (count($out) >= 15) break;
    }
    return $out;
}

function act_posts_list(): void
{
    cms_require();
    $rows = all('SELECT * FROM posts ORDER BY COALESCE(publish_at, updated_at) DESC, id DESC LIMIT 2000');
    json_out(['posts' => array_map('post_out', $rows), 'categories' => array_values(array_map('category_out', blog_categories()))]);
}

function act_posts_get(): void
{
    cms_require();
    json_out(['post' => post_out(find_post(), true)]);
}

/** Create (no id) or update a post. status "published" makes it live at publishAt (now if empty). */
function act_posts_save(): void
{
    $s = cms_require();
    $b = cms_body();
    $id = (int) ($b['id'] ?? 0);
    $old = $id ? one('SELECT * FROM posts WHERE id = ?', [$id]) : null;
    if ($id && !$old) fail('That post no longer exists.', 404);
    if ($old && (int) ($b['version'] ?? 0) !== (int) $old['version']) {
        fail('Someone else saved this post while you were editing. Reload it to see their changes.', 409);
    }

    $title = str_in($b, 'title', 200);
    if (mb_strlen($title) < 2) fail('Give the post a title.', 422, 'title');
    $slug = strtolower(str_in($b, 'slug', 80));
    if ($slug === '') $slug = unique_post_slug(slugify($title), $id);
    if (!valid_slug($slug)) fail('Use lower-case letters, numbers and hyphens for the address, e.g. winter-relief-2027.', 422, 'slug');
    if (one('SELECT id FROM posts WHERE slug = ? AND id <> ?', [$slug, $id])) fail('Another post already uses that address.', 422, 'slug');

    $bodyIn = is_string($b['body'] ?? null) ? $b['body'] : '';
    if (strlen($bodyIn) > 600000) fail('The post is too long. Split it into two posts.', 422, 'body');
    $body = sanitize_html($bodyIn, true);
    $status = (string) ($b['status'] ?? 'draft');
    if (!in_array($status, ['draft', 'published'], true)) fail('Unknown status.', 422);
    if ($status === 'published' && trim(strip_tags($body)) === '' && !str_contains($body, '<img')) fail('Write something before publishing.', 422, 'body');

    $catId = isset($b['categoryId']) && $b['categoryId'] !== null && $b['categoryId'] !== '' ? (int) $b['categoryId'] : null;
    if ($catId !== null && !isset(blog_categories()[$catId])) fail('Choose a category from the list.', 422, 'categoryId');

    $cover = safe_img_src(str_in($b, 'cover', 500));
    $publishAt = utc_time_in($b['publishAt'] ?? null);
    if ($status === 'published' && $publishAt === null) $publishAt = $old['publish_at'] ?? null ?: now();
    $seoIn = is_array($b['seo'] ?? null) ? $b['seo'] : [];
    $seo = ['title' => str_in($seoIn, 'title', 120), 'description' => str_in($seoIn, 'description', 320)];

    $row = [
        'slug' => $slug,
        'title' => $title,
        'excerpt' => str_in($b, 'excerpt', 600),
        'body' => $body,
        'cover' => $cover,
        'cover_alt' => str_in($b, 'coverAlt', 200),
        'category_id' => $catId,
        'tags' => json_enc(tags_in($b['tags'] ?? [])),
        'author' => str_in($b, 'author', 120) ?: $s['name'],
        'status' => $status,
        'featured' => !empty($b['featured']) ? 1 : 0,
        'publish_at' => $publishAt,
        'seo' => json_enc($seo),
        'updated_at' => now(),
        'updated_by' => $s['id'],
    ];

    if (!$old) {
        $id = insert('posts', $row + ['version' => 1, 'created_at' => now(), 'created_by' => $s['id']]);
        audit($status === 'published' ? 'post.publish' : 'post.create', $slug);
        json_out(['post' => post_out(one('SELECT * FROM posts WHERE id = ?', [$id]), true)], 201);
    }
    if ($old['status'] === 'trash') fail('Restore the post from the trash before editing it.', 422);
    save_revision('post', (string) $id, json_enc(post_revision_data($old)), $old['status'] === 'published' ? 'Before update' : null);
    $sets = implode(', ', array_map(fn($k) => "$k = ?", array_keys($row)));
    q("UPDATE posts SET $sets, version = version + 1 WHERE id = ?", [...array_values($row), $id]);
    $was = $old['status'];
    audit($status === 'published' ? ($was === 'published' ? 'post.update' : 'post.publish') : ($was === 'published' ? 'post.unpublish' : 'post.save'), $slug);
    json_out(['post' => post_out(one('SELECT * FROM posts WHERE id = ?', [$id]), true)]);
}

/** The fields an earlier version can bring back into the editor. */
function post_revision_data(array $p): array
{
    $seo = json_dec($p['seo']);
    return [
        'title' => $p['title'], 'slug' => $p['slug'], 'excerpt' => (string) ($p['excerpt'] ?? ''), 'body' => (string) $p['body'],
        'cover' => (string) ($p['cover'] ?? ''), 'coverAlt' => (string) ($p['cover_alt'] ?? ''),
        'categoryId' => $p['category_id'] !== null ? (int) $p['category_id'] : null, 'tags' => post_tags($p['tags'] ?? null),
        'author' => (string) ($p['author'] ?? ''), 'featured' => (bool) $p['featured'], 'seo' => is_array($seo) ? $seo : [],
    ];
}

function act_posts_trash(): void
{
    cms_require();
    $p = find_post();
    q("UPDATE posts SET status = 'trash', version = version + 1, updated_at = ? WHERE id = ?", [now(), $p['id']]);
    audit('post.trash', $p['slug']);
    json_out(['post' => post_out(one('SELECT * FROM posts WHERE id = ?', [$p['id']]))]);
}

/** Out of the trash as a draft: nothing goes back on the site without someone publishing it. */
function act_posts_restore(): void
{
    cms_require();
    $p = find_post();
    q("UPDATE posts SET status = 'draft', version = version + 1, updated_at = ? WHERE id = ?", [now(), $p['id']]);
    audit('post.restore', $p['slug']);
    json_out(['post' => post_out(one('SELECT * FROM posts WHERE id = ?', [$p['id']]))]);
}

function act_posts_delete(): void
{
    cms_require();
    $p = find_post();
    if ($p['status'] !== 'trash') fail('Move the post to the trash first.', 422);
    q('DELETE FROM posts WHERE id = ?', [$p['id']]);
    q("DELETE FROM revisions WHERE kind = 'post' AND ref = ?", [(string) $p['id']]);
    audit('post.delete', $p['slug']);
    json_out(['ok' => true]);
}

function act_posts_duplicate(): void
{
    $s = cms_require();
    $p = find_post();
    $slug = unique_post_slug(substr($p['slug'], 0, 74) . '-copy');
    $id = insert('posts', [
        'slug' => $slug, 'title' => mb_substr($p['title'] . ' (copy)', 0, 200), 'excerpt' => $p['excerpt'], 'body' => $p['body'],
        'cover' => $p['cover'], 'cover_alt' => $p['cover_alt'], 'category_id' => $p['category_id'], 'tags' => $p['tags'],
        'author' => $p['author'], 'status' => 'draft', 'featured' => 0, 'publish_at' => null, 'seo' => $p['seo'], 'version' => 1,
        'created_at' => now(), 'created_by' => $s['id'], 'updated_at' => now(), 'updated_by' => $s['id'],
    ]);
    audit('post.create', $slug, 'Copy of ' . $p['slug']);
    json_out(['post' => post_out(one('SELECT * FROM posts WHERE id = ?', [$id]), true)], 201);
}

// ------------------------------------------------------------------------------------------------ categories

function category_out(array $c): array
{
    $n = one('SELECT COUNT(*) AS n FROM posts WHERE category_id = ? AND status <> ?', [$c['id'], 'trash']);
    return ['id' => (int) $c['id'], 'slug' => $c['slug'], 'name' => $c['name'], 'description' => (string) ($c['description'] ?? ''),
        'sort' => (int) $c['sort'], 'count' => (int) ($n['n'] ?? 0)];
}

function act_categories_save(): void
{
    cms_require();
    $b = cms_body();
    $id = (int) ($b['id'] ?? 0);
    $name = str_in($b, 'name', 80);
    if (mb_strlen($name) < 2) fail('Give the category a name.', 422, 'name');
    $slug = strtolower(str_in($b, 'slug', 80)) ?: slugify($name);
    if (!valid_slug($slug)) fail('Use lower-case letters, numbers and hyphens for the address.', 422, 'slug');
    if (one('SELECT id FROM post_categories WHERE slug = ? AND id <> ?', [$slug, $id])) fail('Another category already uses that address.', 422, 'slug');
    if (one('SELECT id FROM post_categories WHERE LOWER(name) = ? AND id <> ?', [mb_strtolower($name), $id])) fail('A category with that name already exists.', 422, 'name');
    $desc = str_in($b, 'description', 300);
    if ($id) {
        if (!one('SELECT id FROM post_categories WHERE id = ?', [$id])) fail('That category no longer exists.', 404);
        q('UPDATE post_categories SET name = ?, slug = ?, description = ? WHERE id = ?', [$name, $slug, $desc, $id]);
    } else {
        $max = (int) (one('SELECT MAX(sort) AS m FROM post_categories')['m'] ?? 0);
        $id = insert('post_categories', ['name' => $name, 'slug' => $slug, 'description' => $desc, 'sort' => $max + 1]);
    }
    audit('category.save', $slug);
    json_out(['category' => category_out(one('SELECT * FROM post_categories WHERE id = ?', [$id]))]);
}

/** Posts in a deleted category stay, without a category. */
function act_categories_delete(): void
{
    cms_require();
    $id = (int) (cms_body()['id'] ?? 0);
    $c = one('SELECT * FROM post_categories WHERE id = ?', [$id]);
    if (!$c) fail('That category no longer exists.', 404);
    q('UPDATE posts SET category_id = NULL WHERE category_id = ?', [$id]);
    q('DELETE FROM post_categories WHERE id = ?', [$id]);
    audit('category.delete', $c['slug']);
    json_out(['ok' => true]);
}
