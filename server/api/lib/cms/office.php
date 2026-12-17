<?php
declare(strict_types=1);

// Donations, form messages, staff accounts, activity log and the dashboard.

function act_donations_list(): void
{
    cms_require('admin');
    $status = (string) ($_GET['status'] ?? '');
    $search = trim((string) ($_GET['q'] ?? ''));
    $page = max(1, (int) ($_GET['page'] ?? 1));
    $per = 25;
    $where = [];
    $params = [];
    if (in_array($status, DONATION_STATUSES, true)) { $where[] = 'status = ?'; $params[] = $status; }
    if ($search !== '') {
        $where[] = '(ref LIKE ? OR receipt_no LIKE ? OR donor_name LIKE ? OR donor_email LIKE ? OR cause_name LIKE ?)';
        $like = '%' . mb_substr($search, 0, 80) . '%';
        array_push($params, $like, $like, $like, $like, $like);
    }
    $sqlWhere = $where ? 'WHERE ' . implode(' AND ', $where) : '';
    $total = (int) one("SELECT COUNT(*) AS n FROM donations $sqlWhere", $params)['n'];
    $rows = all("SELECT * FROM donations $sqlWhere ORDER BY created_at DESC, id DESC LIMIT $per OFFSET " . (($page - 1) * $per), $params);
    $sums = [];
    foreach (all('SELECT status, COUNT(*) AS n, COALESCE(SUM(amount), 0) AS total FROM donations GROUP BY status') as $r) {
        $sums[$r['status']] = ['count' => (int) $r['n'], 'total' => (int) $r['total']];
    }
    // Every bank attempt for the donations on this page: order, what the bank said, masked card
    $attempts = [];
    if ($rows) {
        ensure_schema();
        $ids = array_map(fn($d) => (int) $d['id'], $rows);
        foreach (all('SELECT * FROM payments WHERE donation_id IN (' . implode(',', $ids) . ') ORDER BY id') as $p) {
            $attempts[(int) $p['donation_id']][] = [
                'orderNo' => $p['order_no'], 'bankOrderId' => $p['gateway_id'], 'status' => $p['status'],
                'bankStatus' => $p['bank_status'] === null ? null : (int) $p['bank_status'],
                'bankStatusLabel' => $p['bank_status'] === null ? null : (BANK_STATUS_LABELS[(int) $p['bank_status']] ?? null),
                'card' => $p['card_mask'], 'authRef' => $p['auth_ref'], 'message' => $p['bank_message'], 'at' => $p['created_at'],
            ];
        }
    }
    json_out([
        'donations' => array_map(fn($d) => public_donation($d, true) + ['payments' => $attempts[(int) $d['id']] ?? []], $rows),
        'page' => $page, 'pages' => max(1, (int) ceil($total / $per)), 'total' => $total, 'summary' => $sums ?: new stdClass(),
    ]);
}

function act_donations_update(): void
{
    $s = cms_require('admin');
    $b = cms_body();
    $d = one('SELECT * FROM donations WHERE id = ?', [(int) ($b['id'] ?? 0)]);
    if (!$d) fail('Donation not found.', 404);
    $action = (string) ($b['action'] ?? '');
    $note = str_in($b, 'staffNote', 500);
    $set = ['updated_at' => now(), 'updated_by' => (int) $s['id']];
    if ($note !== '') $set['staff_note'] = $note;
    if ($action === 'receive') {
        $date = str_in($b, 'receivedAt', 10);
        if (!valid_date($date)) fail('Please enter the date the payment arrived.', 422, 'receivedAt');
        $method = str_in($b, 'method', 20) ?: $d['method'];
        if (!isset(PAY_METHODS[$method])) fail('Please choose how it was paid.', 422, 'method');
        $set += [
            'status' => 'received', 'received_at' => $date, 'method' => $method,
            'payment_ref' => str_in($b, 'paymentRef', 80) ?: null,
            'receipt_no' => $d['receipt_no'] ?: next_receipt_no($date), // issued once, kept if reopened
        ];
    } elseif ($action === 'cancel') {
        $set['status'] = 'cancelled';
    } elseif ($action === 'reopen') {
        $set['status'] = 'pledged';
    } elseif ($action !== 'note') {
        fail('Unknown action.', 422);
    }
    $cols = implode(', ', array_map(fn($k) => "$k = ?", array_keys($set)));
    q("UPDATE donations SET $cols WHERE id = ?", [...array_values($set), $d['id']]);
    $d = one('SELECT * FROM donations WHERE id = ?', [$d['id']]);
    audit('donation.' . $action, $d['ref'], $action === 'receive' ? 'Receipt ' . $d['receipt_no'] : null, (int) $s['id']);
    if ($action === 'receive' && !empty($b['notify'])) {
        send_mail(
            $d['donor_email'],
            "Receipt {$d['receipt_no']}: thank you for your donation",
            "Assalam-o-Alaikum {$d['donor_name']},\n\nWe have received your donation of PKR " . number_format((int) $d['amount'])
            . " for {$d['cause_name']}. JazakAllah khair.\n\nReceipt no.: {$d['receipt_no']}\nReference: {$d['ref']}\n\n"
            . "Download your receipt any time from your account: " . app_link('/account')
            . "\n(Log in or register with this email address to see it.)" . mail_footer()
        );
    }
    json_out(['donation' => public_donation($d, true)]);
}

/** Asks the bank about a card donation that has not been confirmed (e.g. the donor closed the page). */
function act_donations_check(): void
{
    $s = cms_require('admin');
    $d = one('SELECT * FROM donations WHERE id = ?', [(int) (cms_body()['id'] ?? 0)]);
    if (!$d) fail('Donation not found.', 404);
    if (!payments_enabled()) fail('Online card payment is not connected, so there is nothing to ask the bank.', 422);
    ensure_schema();
    $attempts = all('SELECT * FROM payments WHERE donation_id = ? ORDER BY id DESC', [$d['id']]);
    if (!$attempts) fail('No online payment was started for this donation.', 422);
    $state = 'declined';
    foreach ($attempts as $p) {
        $one = payment_check($p);
        if ($one === 'paid') { $state = 'paid'; break; }
        if ($one === 'pending') $state = 'pending';
    }
    audit('donation.check', $d['ref'], 'Bank says: ' . $state, (int) $s['id']);
    json_out(['state' => $state, 'donation' => public_donation(one('SELECT * FROM donations WHERE id = ?', [$d['id']]), true)]);
}

/** A donation made at the office, by bank transfer or cheque: recorded as received. */
function act_donations_create(): void
{
    $s = cms_require('admin');
    $b = cms_body();
    $fields = donation_fields($b);
    $name = str_in($b, 'name', 120);
    $email = strtolower(str_in($b, 'email', 190));
    $date = str_in($b, 'receivedAt', 10);
    if (mb_strlen($name) < 2) fail("Please enter the donor's name.", 422, 'name');
    if (!valid_email($email)) fail("Please enter the donor's email so they can see this in their account.", 422, 'email');
    if (!valid_date($date)) fail('Please enter the date the payment arrived.', 422, 'receivedAt');
    $owner = one('SELECT id FROM users WHERE email = ? AND email_verified_at IS NOT NULL', [$email]);
    $id = insert('donations', $fields + [
        'user_id' => $owner ? (int) $owner['id'] : null,
        'ref' => new_ref(),
        'receipt_no' => next_receipt_no($date),
        'donor_name' => $name,
        'donor_email' => $email,
        'donor_phone' => clean_phone(str_in($b, 'phone', 30)) ?: null,
        'status' => 'received',
        'anonymous' => 0,
        'source' => 'office',
        'payment_ref' => str_in($b, 'paymentRef', 80) ?: null,
        'received_at' => $date,
        'staff_note' => str_in($b, 'staffNote', 500) ?: null,
        'created_at' => now(),
        'updated_at' => now(),
        'updated_by' => (int) $s['id'],
    ]);
    $d = one('SELECT * FROM donations WHERE id = ?', [$id]);
    audit('donation.create', $d['ref'], 'PKR ' . number_format((int) $d['amount']) . ' · ' . $d['cause_name'], (int) $s['id']);
    json_out(['donation' => public_donation($d, true)], 201);
}

function act_donations_pdf(): void
{
    cms_require('admin');
    require_once AKT_ROOT . '/lib/pdf.php';
    require_once AKT_ROOT . '/lib/receipt.php';
    $d = one('SELECT * FROM donations WHERE id = ?', [(int) ($_GET['id'] ?? 0)]);
    if (!$d) fail('Donation not found.', 404);
    if ($d['status'] === 'cancelled') fail('This pledge was cancelled, so there is no document for it.', 410);
    $pdf = receipt_pdf($d);
    $name = ($d['status'] === 'received' ? 'Receipt-' . $d['receipt_no'] : 'Pledge-' . $d['ref']) . '.pdf';
    header('Content-Type: application/pdf');
    header('Content-Disposition: attachment; filename="' . $name . '"');
    header('Content-Length: ' . strlen($pdf));
    echo $pdf;
    exit;
}

function act_messages_list(): void
{
    cms_require();
    $kind = (string) ($_GET['kind'] ?? '');
    $page = max(1, (int) ($_GET['page'] ?? 1));
    $per = 25;
    $where = in_array($kind, ['contact', 'volunteer'], true) ? 'WHERE kind = ?' : '';
    $params = $where ? [$kind] : [];
    $total = (int) one("SELECT COUNT(*) AS n FROM messages $where", $params)['n'];
    $rows = all("SELECT id, kind, name, email, phone, subject, body, created_at FROM messages $where ORDER BY id DESC LIMIT $per OFFSET " . (($page - 1) * $per), $params);
    json_out(['messages' => $rows, 'page' => $page, 'pages' => max(1, (int) ceil($total / $per)), 'total' => $total]);
}

// ------------------------------------------------------------------------------------------------
// Staff accounts (administrators only)
// ------------------------------------------------------------------------------------------------

/** A strong random password, shown once to the administrator who created or reset it. */
function random_password(int $len = 20): string
{
    $sets = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnopqrstuvwxyz', '23456789', '!@#%*-_=+?'];
    $all = implode('', $sets);
    $chars = [];
    foreach ($sets as $set) $chars[] = $set[random_int(0, strlen($set) - 1)];
    while (count($chars) < $len) $chars[] = $all[random_int(0, strlen($all) - 1)];
    for ($i = count($chars) - 1; $i > 0; $i--) { $j = random_int(0, $i); [$chars[$i], $chars[$j]] = [$chars[$j], $chars[$i]]; }
    return implode('', $chars);
}

function staff_row(int $id): array
{
    $s = one('SELECT * FROM staff WHERE id = ?', [$id]);
    if (!$s) fail('That account no longer exists.', 404);
    return $s;
}

function admins_left(int $exceptId): int
{
    return (int) one("SELECT COUNT(*) AS n FROM staff WHERE role = 'admin' AND disabled = 0 AND id <> ?", [$exceptId])['n'];
}

function act_users_list(): void
{
    cms_require('admin');
    json_out(['users' => array_map('public_staff', all('SELECT * FROM staff ORDER BY role, username'))]);
}

function act_users_create(): void
{
    cms_require('admin');
    $b = cms_body();
    $username = strtolower(str_in($b, 'username', 60));
    $name = str_in($b, 'name', 120);
    $email = strtolower(str_in($b, 'email', 190));
    $role = (string) ($b['role'] ?? 'editor');
    if (!preg_match('/^[a-z0-9._-]{3,40}$/', $username)) fail('Usernames are 3 to 40 lower-case letters, numbers, dots or hyphens.', 422, 'username');
    if (one('SELECT id FROM staff WHERE username = ?', [$username])) fail('That username is taken.', 422, 'username');
    if (mb_strlen($name) < 2) fail('Please enter their name.', 422, 'name');
    if ($email !== '' && !valid_email($email)) fail('Please enter a valid email address.', 422, 'email');
    if (!in_array($role, CMS_ROLES, true)) fail('Choose a role.', 422, 'role');
    $password = random_password();
    $id = insert('staff', [
        'username' => $username, 'name' => $name, 'email' => $email ?: null, 'role' => $role,
        'password_hash' => password_hash($password, PASSWORD_DEFAULT), 'created_at' => now(),
    ]);
    audit('staff.create', $username, 'Role: ' . $role);
    json_out(['user' => public_staff(staff_row($id)), 'password' => $password], 201);
}

function act_users_update(): void
{
    $me = cms_require('admin');
    $b = cms_body();
    $s = staff_row((int) ($b['id'] ?? 0));
    $name = str_in($b, 'name', 120) ?: $s['name'];
    $email = strtolower(str_in($b, 'email', 190));
    $role = (string) ($b['role'] ?? $s['role']);
    $disabled = !empty($b['disabled']) ? 1 : 0;
    if ($email !== '' && !valid_email($email)) fail('Please enter a valid email address.', 422, 'email');
    if (!in_array($role, CMS_ROLES, true)) fail('Choose a role.', 422, 'role');
    if ((int) $s['id'] === (int) $me['id'] && ($role !== 'admin' || $disabled)) fail('You cannot remove your own administrator rights.', 422);
    if ($s['role'] === 'admin' && ($role !== 'admin' || $disabled) && admins_left((int) $s['id']) === 0) fail('Keep at least one active administrator.', 422);
    q('UPDATE staff SET name = ?, email = ?, role = ?, disabled = ? WHERE id = ?', [$name, $email ?: null, $role, $disabled, $s['id']]);
    audit('staff.update', $s['username'], "Role: $role" . ($disabled ? ', disabled' : ''));
    json_out(['user' => public_staff(staff_row((int) $s['id']))]);
}

/** New one-time password (and optionally clears two-step sign-in); signs the person out everywhere. */
function act_users_reset(): void
{
    $me = cms_require('admin');
    $b = cms_body();
    $s = staff_row((int) ($b['id'] ?? 0));
    if ((int) $s['id'] === (int) $me['id']) fail('Change your own password under My account.', 422);
    $password = random_password();
    $set = 'password_hash = ?, password_changed_at = NULL, locked_until = NULL';
    if (!empty($b['clearTotp'])) $set .= ', totp_secret = NULL, totp_last = NULL';
    q("UPDATE staff SET $set WHERE id = ?", [password_hash($password, PASSWORD_DEFAULT), $s['id']]);
    // password_changed_at changes from a date to NULL, which ends their open sessions
    q('DELETE FROM rate_limits WHERE bucket = ?', ['cms-fail:user:' . $s['username']]);
    audit('staff.reset', $s['username'], !empty($b['clearTotp']) ? 'Password reset, two-step sign-in cleared' : 'Password reset');
    json_out(['user' => public_staff(staff_row((int) $s['id'])), 'password' => $password]);
}

function act_users_unlock(): void
{
    cms_require('admin');
    $s = staff_row((int) (cms_body()['id'] ?? 0));
    q('UPDATE staff SET locked_until = NULL WHERE id = ?', [$s['id']]);
    q('DELETE FROM rate_limits WHERE bucket = ?', ['cms-fail:user:' . $s['username']]);
    audit('staff.unlock', $s['username']);
    json_out(['user' => public_staff(staff_row((int) $s['id']))]);
}

function act_users_delete(): void
{
    $me = cms_require('admin');
    $s = staff_row((int) (cms_body()['id'] ?? 0));
    if ((int) $s['id'] === (int) $me['id']) fail('You cannot delete your own account.', 422);
    if ($s['role'] === 'admin' && admins_left((int) $s['id']) === 0) fail('Keep at least one active administrator.', 422);
    q('DELETE FROM staff WHERE id = ?', [$s['id']]);
    audit('staff.delete', $s['username']);
    json_out(['ok' => true]);
}

// ------------------------------------------------------------------------------------------------

function act_activity(): void
{
    $me = cms_require();
    $page = max(1, (int) ($_GET['page'] ?? 1));
    $per = 50;
    // Editors see their own activity; administrators see everyone's
    $where = $me['role'] === 'admin' ? '' : 'WHERE staff_id = ?';
    $params = $me['role'] === 'admin' ? [] : [$me['id']];
    $total = (int) one("SELECT COUNT(*) AS n FROM audit_log $where", $params)['n'];
    $rows = all("SELECT * FROM audit_log $where ORDER BY id DESC LIMIT $per OFFSET " . (($page - 1) * $per), $params);
    json_out([
        'entries' => array_map(fn($r) => [
            'id' => (int) $r['id'], 'by' => by_name($r['staff_id']), 'action' => $r['action'], 'target' => $r['target'],
            'detail' => $r['detail'], 'ip' => $me['role'] === 'admin' ? $r['ip'] : null, 'at' => $r['created_at'],
        ], $rows),
        'page' => $page, 'pages' => max(1, (int) ceil($total / $per)),
    ]);
}

function act_dashboard(): void
{
    $me = cms_require();
    $out = [
        'pages' => (int) one('SELECT COUNT(*) AS n FROM pages')['n'],
        'drafts' => (int) one("SELECT COUNT(*) AS n FROM pages WHERE status <> 'published' OR published IS NULL OR draft <> published")['n'],
        'media' => (int) one('SELECT COUNT(*) AS n FROM media')['n'],
        'postsLive' => (int) one('SELECT COUNT(*) AS n FROM posts WHERE ' . POST_LIVE_SQL, [now()])['n'],
        'postsWaiting' => (int) one("SELECT COUNT(*) AS n FROM posts WHERE status = 'draft' OR (status = 'published' AND publish_at > ?)", [now()])['n'],
        'edited' => array_map(fn($r) => ['key' => $r['ckey'], 'at' => $r['updated_at'], 'by' => by_name($r['updated_by'])],
            all('SELECT ckey, updated_at, updated_by FROM content ORDER BY updated_at DESC LIMIT 8')),
        'messages7d' => (int) one('SELECT COUNT(*) AS n FROM messages WHERE created_at > ?', [gmdate('Y-m-d H:i:s', time() - 7 * 86400)])['n'],
    ];
    if ($me['role'] === 'admin') {
        $sums = [];
        foreach (all('SELECT status, COUNT(*) AS n, COALESCE(SUM(amount), 0) AS total FROM donations GROUP BY status') as $r) {
            $sums[$r['status']] = ['count' => (int) $r['n'], 'total' => (int) $r['total']];
        }
        $out['donations'] = $sums ?: new stdClass();
        $out['recentDonations'] = array_map(fn($d) => public_donation($d, true), all('SELECT * FROM donations ORDER BY id DESC LIMIT 6'));
        $out['failedLogins24h'] = (int) one("SELECT COUNT(*) AS n FROM audit_log WHERE action IN ('login.failed','login.badcode','login.locked','login.blocked') AND created_at > ?", [gmdate('Y-m-d H:i:s', time() - 86400)])['n'];
    }
    json_out($out);
}
