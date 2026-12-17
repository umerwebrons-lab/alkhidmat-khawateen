<?php
// Command-line tool for the CMS (hPanel → Advanced → SSH, or `php api/cms/cli.php ...` locally).
//   php api/cms/cli.php list
//   php api/cms/cli.php create <username> <admin|editor> ["Full Name"]   prints a one-time password
//   php api/cms/cli.php reset <username> [--clear-2fa]                     prints a one-time password
//   php api/cms/cli.php unlock <username>
//   php api/cms/cli.php reconcile                                         asks the bank about unpaid card payments (run from cron)
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
define('AKT_NO_SESSION', true);
require dirname(__DIR__) . '/_bootstrap.php';
require AKT_ROOT . '/lib/cms.php';
require AKT_ROOT . '/lib/cms/office.php';
ensure_schema();

function out(string $s): void { fwrite(STDOUT, $s . PHP_EOL); }
function stop(string $s): void { fwrite(STDERR, $s . PHP_EOL); exit(1); }

$cmd = $argv[1] ?? '';
$user = strtolower((string) ($argv[2] ?? ''));

switch ($cmd) {
    case 'list':
        foreach (all('SELECT * FROM staff ORDER BY username') as $s) {
            out(sprintf('%-20s %-7s %s%s', $s['username'], $s['role'], $s['name'], $s['disabled'] ? '  (disabled)' : ''));
        }
        break;
    case 'create':
        $role = $argv[3] ?? 'editor';
        if (!preg_match('/^[a-z0-9._-]{3,40}$/', $user)) stop('Usernames are 3 to 40 lower-case letters, numbers, dots or hyphens.');
        if (!in_array($role, CMS_ROLES, true)) stop('Role must be admin or editor.');
        if (one('SELECT id FROM staff WHERE username = ?', [$user])) stop('That username is taken.');
        $pw = random_password();
        insert('staff', ['username' => $user, 'name' => $argv[4] ?? $user, 'role' => $role, 'password_hash' => password_hash($pw, PASSWORD_DEFAULT), 'created_at' => now()]);
        audit('staff.create', $user, "Created from the command line ($role)", null);
        out("Created $user ($role). One-time password: $pw");
        break;
    case 'reset':
        $s = one('SELECT * FROM staff WHERE username = ?', [$user]);
        if (!$s) stop('No such user.');
        $pw = random_password();
        $extra = in_array('--clear-2fa', $argv, true) ? ', totp_secret = NULL, totp_last = NULL' : '';
        q("UPDATE staff SET password_hash = ?, password_changed_at = NULL, locked_until = NULL, disabled = 0$extra WHERE id = ?", [password_hash($pw, PASSWORD_DEFAULT), $s['id']]);
        q('DELETE FROM rate_limits WHERE bucket = ?', ['cms-fail:user:' . $user]);
        audit('staff.reset', $user, 'Reset from the command line', null);
        out("New one-time password for $user: $pw");
        break;
    case 'unlock':
        q('UPDATE staff SET locked_until = NULL WHERE username = ?', [$user]);
        q('DELETE FROM rate_limits WHERE bucket = ?', ['cms-fail:user:' . $user]);
        out("Unlocked $user.");
        break;
    case 'reconcile':
        // Donors who paid but never came back to the site (closed the tab) are confirmed here.
        if (!payments_enabled()) stop('Online card payment is not connected.');
        $n = 0; $paid = 0;
        $cut = gmdate('Y-m-d H:i:s', time() - 120);
        $old = gmdate('Y-m-d H:i:s', time() - 3 * 86400);
        foreach (all("SELECT * FROM payments WHERE status IN ('created', 'declined') AND gateway_id IS NOT NULL AND created_at < ? AND created_at > ? ORDER BY id DESC LIMIT 200", [$cut, $old]) as $p) {
            $n++;
            if (payment_check($p) === 'paid') $paid++;
        }
        out("Checked $n unpaid payment(s); $paid confirmed as paid.");
        break;
    default:
        out("Usage: php api/cms/cli.php list | create <user> <admin|editor> [\"Name\"] | reset <user> [--clear-2fa] | unlock <user> | reconcile");
}
