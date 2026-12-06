<?php
declare(strict_types=1);

// Media library: photos uploaded from the CMS. Every upload is checked, re-encoded (which drops anything
// hidden inside the file) and resized, then stored under /uploads/YYYY/MM/.

const MEDIA_MAX_BYTES = 8 * 1024 * 1024;
const MEDIA_MAX_SIDE = 2400;
const MEDIA_TYPES = [IMAGETYPE_JPEG => ['jpg', 'image/jpeg'], IMAGETYPE_PNG => ['png', 'image/png'], IMAGETYPE_GIF => ['gif', 'image/gif'], IMAGETYPE_WEBP => ['webp', 'image/webp']];

function uploads_dir(): string
{
    return rtrim((string) cfg('uploads_dir', dirname(AKT_ROOT) . '/uploads'), '/\\');
}

function uploads_url(): string
{
    return rtrim((string) cfg('uploads_url', '/uploads'), '/');
}

/** The uploads folder never runs scripts or lists its files. */
function protect_uploads(string $dir): void
{
    $file = $dir . '/.htaccess';
    if (is_file($file)) return;
    file_put_contents($file, "# Uploaded photos only: nothing here may run as a script\nOptions -Indexes -ExecCGI\n"
        . "RemoveHandler .php .phtml .php3 .php4 .php5 .php7 .php8 .phar .pl .py .cgi .sh\n"
        . "RemoveType .php .phtml .php3 .php4 .php5 .php7 .php8 .phar\n"
        . "<FilesMatch \"(?i)\\.(php\\d?|phtml|phar|pl|py|cgi|sh|html?|svg|js)$\">\n  Require all denied\n</FilesMatch>\n"
        . "<IfModule mod_headers.c>\n  Header set X-Content-Type-Options \"nosniff\"\n</IfModule>\n");
}

function media_out(array $m): array
{
    return [
        'id' => (int) $m['id'], 'url' => $m['path'], 'name' => $m['name'], 'mime' => $m['mime'],
        'width' => (int) $m['width'], 'height' => (int) $m['height'], 'size' => (int) $m['size'],
        'alt' => $m['alt'] ?? '', 'createdAt' => $m['created_at'], 'by' => by_name($m['created_by']),
    ];
}

function act_media_list(): void
{
    cms_require();
    $q = trim((string) ($_GET['q'] ?? ''));
    $page = max(1, (int) ($_GET['page'] ?? 1));
    $per = 60;
    $where = $q !== '' ? 'WHERE name LIKE ? OR alt LIKE ?' : '';
    $params = $q !== '' ? ['%' . mb_substr($q, 0, 80) . '%', '%' . mb_substr($q, 0, 80) . '%'] : [];
    $total = (int) one("SELECT COUNT(*) AS n FROM media $where", $params)['n'];
    $rows = all("SELECT * FROM media $where ORDER BY id DESC LIMIT $per OFFSET " . (($page - 1) * $per), $params);
    json_out(['media' => array_map('media_out', $rows), 'page' => $page, 'pages' => max(1, (int) ceil($total / $per)), 'total' => $total]);
}

function act_media_upload(): void
{
    $s = cms_require();
    rate_limit('cms-upload:' . $s['id'], 120, 3600, 'That is a lot of uploads in one hour. Please wait a little.');
    $f = $_FILES['file'] ?? null;
    if (!$f || is_array($f['error'])) fail('Choose a photo to upload.', 422);
    if ($f['error'] === UPLOAD_ERR_INI_SIZE || $f['error'] === UPLOAD_ERR_FORM_SIZE || $f['size'] > MEDIA_MAX_BYTES) {
        fail('That file is larger than 8 MB. Make it smaller and try again.', 422);
    }
    if ($f['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($f['tmp_name'])) fail('The upload did not finish. Please try again.', 422);
    $info = @getimagesize($f['tmp_name']);
    if (!$info || !isset(MEDIA_TYPES[$info[2]])) fail('Upload a JPG, PNG, WebP or GIF photo.', 422);
    [$w, $h, $type] = $info;
    if ($w < 1 || $h < 1 || $w > 12000 || $h > 12000 || $w * $h > 50_000_000) fail('That image is too large to process.', 422);
    [$ext, $mime] = MEDIA_TYPES[$type];

    $base = strtolower(pathinfo((string) $f['name'], PATHINFO_FILENAME));
    $base = trim(preg_replace('/[^a-z0-9]+/', '-', $base) ?? '', '-') ?: 'photo';
    $base = substr($base, 0, 50);
    $sub = gmdate('Y') . '/' . gmdate('m');
    $dir = uploads_dir() . '/' . $sub;
    if (!is_dir($dir) && !mkdir($dir, 0755, true)) fail('The uploads folder cannot be written. Check its permissions in File Manager.', 500);
    protect_uploads(uploads_dir());
    $file = $base . '-' . bin2hex(random_bytes(3)) . '.' . $ext;
    $dest = $dir . '/' . $file;

    $saved = false;
    if (function_exists('imagecreatefromstring')) {
        $img = @imagecreatefromstring((string) file_get_contents($f['tmp_name']));
        if ($img === false) fail('That photo could not be read. Try saving it again as JPG or PNG.', 422);
        if ($type === IMAGETYPE_JPEG && function_exists('exif_read_data')) {
            // phone photos: turn them the right way up before the orientation tag is dropped
            $o = (int) (@exif_read_data($f['tmp_name'])['Orientation'] ?? 1);
            $rot = [3 => 180, 6 => -90, 8 => 90][$o] ?? 0;
            if ($rot) { $r = imagerotate($img, $rot, 0); if ($r) { imagedestroy($img); $img = $r; } }
        }
        $w = imagesx($img); $h = imagesy($img);
        if (max($w, $h) > MEDIA_MAX_SIDE) {
            $scale = MEDIA_MAX_SIDE / max($w, $h);
            $nw = max(1, (int) round($w * $scale)); $nh = max(1, (int) round($h * $scale));
            $resized = imagecreatetruecolor($nw, $nh);
            imagealphablending($resized, false);
            imagesavealpha($resized, true);
            imagecopyresampled($resized, $img, 0, 0, 0, 0, $nw, $nh, $w, $h);
            imagedestroy($img);
            $img = $resized; $w = $nw; $h = $nh;
        }
        imagesavealpha($img, true);
        $saved = match ($type) {
            IMAGETYPE_JPEG => imagejpeg($img, $dest, 85),
            IMAGETYPE_PNG => imagepng($img, $dest, 7),
            IMAGETYPE_WEBP => function_exists('imagewebp') && imagewebp($img, $dest, 85),
            IMAGETYPE_GIF => imagegif($img, $dest),
        };
        imagedestroy($img);
    }
    // Without the GD extension the checked original is kept (its extension always matches its real type)
    if (!$saved && !move_uploaded_file($f['tmp_name'], $dest)) fail('The photo could not be saved.', 500);
    @chmod($dest, 0644);

    $url = uploads_url() . '/' . $sub . '/' . $file;
    $id = insert('media', [
        'path' => $url, 'name' => mb_substr((string) $f['name'], 0, 160), 'mime' => $mime, 'width' => $w, 'height' => $h,
        'size' => (int) filesize($dest), 'alt' => str_in($_POST, 'alt', 255) ?: null, 'created_at' => now(), 'created_by' => $s['id'],
    ]);
    audit('media.upload', $url);
    json_out(['media' => media_out(one('SELECT * FROM media WHERE id = ?', [$id]))], 201);
}

function act_media_update(): void
{
    cms_require();
    $b = cms_body();
    $m = one('SELECT * FROM media WHERE id = ?', [(int) ($b['id'] ?? 0)]);
    if (!$m) fail('That photo no longer exists.', 404);
    q('UPDATE media SET alt = ? WHERE id = ?', [str_in($b, 'alt', 255) ?: null, $m['id']]);
    json_out(['media' => media_out(one('SELECT * FROM media WHERE id = ?', [$m['id']]))]);
}

function act_media_delete(): void
{
    cms_require();
    $m = one('SELECT * FROM media WHERE id = ?', [(int) (cms_body()['id'] ?? 0)]);
    if (!$m) fail('That photo no longer exists.', 404);
    $prefix = uploads_url() . '/';
    if (str_starts_with($m['path'], $prefix)) {
        $rel = substr($m['path'], strlen($prefix));
        if (preg_match('#^\d{4}/\d{2}/[a-z0-9-]+\.(jpg|png|gif|webp)$#', $rel)) @unlink(uploads_dir() . '/' . $rel);
    }
    q('DELETE FROM media WHERE id = ?', [$m['id']]);
    audit('media.delete', $m['path']);
    json_out(['ok' => true]);
}
