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
    // The CMS opens at https://your-site/admin.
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

    // Card payments: Meezan Bank e-commerce gateway (MBL EPG 1.32), hosted payment page.
    // Leave 'provider' empty until the bank has given you the merchant username and password; the site then
    // records pledges and charges nothing. To switch on: provider => 'meezan'.
    // The site calls base_url + /register.do and /getOrderStatusExtended.do. Use the bank's test (sandbox)
    // address first, then the live one: https://acquiring.meezanbank.com/payment/rest
    // The return address the bank sends donors back to is built from app_url:
    // <app_url>/donate/confirm/<ref>/<token> (ask the bank to allow your domain if they restrict return URLs).
    'payments' => [
        'provider' => '',
        'base_url' => 'https://acquiring.meezanbank.com/payment/rest',
        'username' => '',
        'password' => '',
        'currency' => '586',        // PKR
        'amount_multiplier' => 100, // the bank counts in paisa
        'session_secs' => 1200,     // how long the bank keeps the payment page open
    ],
    // Cron (hPanel → Advanced → Cron Jobs), every 10 minutes: confirms payments where the donor paid but closed the tab
    //   php /home/<user>/domains/<site>/public_html/api/cms/cli.php reconcile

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
