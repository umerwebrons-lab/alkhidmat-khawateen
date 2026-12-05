<?php
// GET ?status=&q=&page=: all donations for staff, with totals.
require dirname(__DIR__) . '/_bootstrap.php';
require_method('GET');
require_admin();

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

json_out([
    'donations' => array_map(fn($d) => public_donation($d, true), $rows),
    'page' => $page,
    'pages' => max(1, (int) ceil($total / $per)),
    'total' => $total,
    'summary' => $sums,
]);
