<?php
// Copy this file to config.php (same folder) on the server and fill it in.
// config.php is never overwritten by a new upload and is not in the git repository.
return [
    // hPanel → Databases → MySQL Databases: create a database and user, then put them here.
    'db' => [
        'dsn'  => 'mysql:host=localhost;dbname=u000000000_akt;charset=utf8mb4',
        'user' => 'u000000000_akt',
        'pass' => 'CHANGE-ME',
    ],

    // Full address of the website, no trailing slash. Used in email links.
    'app_url' => 'https://www.example.org',

    // Emails are sent with PHP mail(). Use an address on your own domain (create it in hPanel → Emails).
    'mail_from' => 'no-reply@example.org',
    // Where new pledges, contact messages and volunteer forms are sent.
    'mail_to' => 'info@alkhidmatkhawateen.org',

    // ---- Website CMS -------------------------------------------------------------------------
    // The CMS opens only at https://your-site/<cms_key> (there is no link to it anywhere on the site).
    // 24 to 64 letters and numbers. Keep it secret; change it if it ever leaks (php api/cms/cli.php new-key).
    'cms_key' => '',
    // First administrator: created on the first sign-in while no staff accounts exist. After that this
    // entry is ignored (manage people under CMS → Users). The hash is made with PHP password_hash().
    'cms_bootstrap' => [
        'username' => '',
        'name' => 'Administrator',
        'password_hash' => '',
    ],

    // Google sign-in: console.cloud.google.com → APIs & Services → Credentials →
    // OAuth client ID (Web application). Add your site under "Authorised JavaScript origins".
    'google_client_id' => '',

    // Cloudflare Turnstile (free): dash.cloudflare.com → Turnstile → Add site.
    // Leave both empty to run without it (honeypot, timing and rate limits still apply).
    'turnstile' => [
        'site_key' => '',
        'secret'   => '',
    ],

    // Printed on PDF receipts.
    'org' => [
        'name'    => 'Alkhidmat Khawateen Trust Pakistan',
        'ntn'     => '4336457-8',
        'phone'   => '0800-77778',
        'email'   => 'info@alkhidmatkhawateen.org',
        'website' => 'alkhidmatkhawateen.org',
        'bank'    => 'Meezan Bank · A/C 10270107921348 · IBAN PK23MEZN0010270107921348',
    ],

    // Show error details in API responses. Keep false on the live site.
    'debug' => false,
];
