<?php
// Local development only (npm run dev:api sets AKT_DEV=1). Never deployed.
$data = getenv('AKT_DATA') ?: __DIR__ . '/_data';
return [
    'data_dir' => $data,
    'db' => ['dsn' => 'sqlite:' . $data . '/dev.sqlite', 'user' => null, 'pass' => null],
    'app_url' => 'http://localhost:5173',
    'mail_from' => 'no-reply@localhost',
    'mail_to' => 'office@localhost',
    'mail_log' => $data . '/mail.log', // emails are written here instead of being sent
    // Website CMS (local only). Open http://localhost:5173/devcms7f3k9q2m8w4z6x1v5b0n and sign in as
    // admin / dev-admin-pass-1 (created on first sign-in while there are no staff accounts).
    'cms_key' => 'devcms7f3k9q2m8w4z6x1v5b0n',
    'cms_bootstrap' => ['username' => 'admin', 'name' => 'Dev Admin', 'password_hash' => password_hash('dev-admin-pass-1', PASSWORD_DEFAULT)],
    'uploads_dir' => getenv('AKT_UPLOADS') ?: dirname(__DIR__) . '/uploads',
    'google_client_id' => getenv('AKT_GOOGLE_CLIENT_ID') ?: '',
    // Cloudflare's public test keys: the widget always passes. Set AKT_NO_TURNSTILE=1 to switch it off.
    'turnstile' => getenv('AKT_NO_TURNSTILE') === '1' ? ['site_key' => '', 'secret' => ''] : [
        'site_key' => '1x00000000000000000000AA',
        'secret'   => '1x0000000000000000000000000000000AA',
    ],
    'org' => [
        'name'    => 'Alkhidmat Khawateen Trust Pakistan',
        'ntn'     => '4336457-8',
        'phone'   => '0800-77778',
        'email'   => 'info@alkhidmatkhawateen.org',
        'website' => 'alkhidmatkhawateen.org',
        'bank'    => 'Meezan Bank · A/C 10270107921348 · IBAN PK23MEZN0010270107921348',
    ],
    'debug' => true,
    // Tests need tighter or looser limits than the live site
    'rate_scale' => (int) (getenv('AKT_RATE_SCALE') ?: 1),
    'min_form_ms' => (int) (getenv('AKT_MIN_FORM_MS') ?: 2500),
];
