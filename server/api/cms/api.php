<?php
// The only web entry point of the CMS API: /api/cms/api.php?a=<action>
// Without the secret key header every request gets a plain 404, as if the CMS did not exist.
declare(strict_types=1);
define('AKT_NO_SESSION', true);
require dirname(__DIR__) . '/_bootstrap.php';
require AKT_ROOT . '/lib/cms.php';

cms_gate();
ensure_schema();
cms_start();

foreach (['auth', 'content', 'media', 'office', 'blog'] as $f) require AKT_ROOT . "/lib/cms/$f.php";

function cms_body(): array
{
    return body(4 * 1024 * 1024);
}

// action => [method, handler]. Handlers check the signed-in role themselves.
$routes = [
    'me' => ['GET', 'act_me'],
    'login' => ['POST', 'act_login'],
    'logout' => ['POST', 'act_logout'],
    'profile' => ['POST', 'act_profile'],
    'password' => ['POST', 'act_password'],
    'totp.setup' => ['POST', 'act_totp_setup'],
    'totp.enable' => ['POST', 'act_totp_enable'],
    'totp.disable' => ['POST', 'act_totp_disable'],

    'dashboard' => ['GET', 'act_dashboard'],
    'content.get' => ['GET', 'act_content_get'],
    'content.save' => ['POST', 'act_content_save'],
    'content.reset' => ['POST', 'act_content_reset'],
    'revisions' => ['GET', 'act_revisions'],
    'revision' => ['GET', 'act_revision_get'],
    'revision.restore' => ['POST', 'act_revision_restore'],

    'pages.list' => ['GET', 'act_pages_list'],
    'pages.get' => ['GET', 'act_pages_get'],
    'pages.save' => ['POST', 'act_pages_save'],
    'pages.publish' => ['POST', 'act_pages_publish'],
    'pages.unpublish' => ['POST', 'act_pages_unpublish'],
    'pages.delete' => ['POST', 'act_pages_delete'],
    'pages.duplicate' => ['POST', 'act_pages_duplicate'],

    'posts.list' => ['GET', 'act_posts_list'],
    'posts.get' => ['GET', 'act_posts_get'],
    'posts.save' => ['POST', 'act_posts_save'],
    'posts.trash' => ['POST', 'act_posts_trash'],
    'posts.restore' => ['POST', 'act_posts_restore'],
    'posts.delete' => ['POST', 'act_posts_delete'],
    'posts.duplicate' => ['POST', 'act_posts_duplicate'],
    'categories.save' => ['POST', 'act_categories_save'],
    'categories.delete' => ['POST', 'act_categories_delete'],

    'media.list' => ['GET', 'act_media_list'],
    'media.upload' => ['POST', 'act_media_upload'],
    'media.update' => ['POST', 'act_media_update'],
    'media.delete' => ['POST', 'act_media_delete'],

    'donations.list' => ['GET', 'act_donations_list'],
    'donations.update' => ['POST', 'act_donations_update'],
    'donations.create' => ['POST', 'act_donations_create'],
    'donations.pdf' => ['GET', 'act_donations_pdf'],
    'messages.list' => ['GET', 'act_messages_list'],

    'users.list' => ['GET', 'act_users_list'],
    'users.create' => ['POST', 'act_users_create'],
    'users.update' => ['POST', 'act_users_update'],
    'users.reset' => ['POST', 'act_users_reset'],
    'users.unlock' => ['POST', 'act_users_unlock'],
    'users.delete' => ['POST', 'act_users_delete'],
    'activity' => ['GET', 'act_activity'],
];

$action = (string) ($_GET['a'] ?? '');
if (!isset($routes[$action])) fail('Unknown action.', 404);
[$method, $handler] = $routes[$action];
require_method($method);
if ($method === 'POST') cms_require_csrf();
$handler();
