<?php
// GET ?kind=contact|volunteer&page=: messages from the website forms.
require dirname(__DIR__) . '/_bootstrap.php';
require_method('GET');
require_admin();

$kind = (string) ($_GET['kind'] ?? '');
$page = max(1, (int) ($_GET['page'] ?? 1));
$per = 25;
$where = in_array($kind, ['contact', 'volunteer'], true) ? 'WHERE kind = ?' : '';
$params = $where ? [$kind] : [];
$total = (int) one("SELECT COUNT(*) AS n FROM messages $where", $params)['n'];
$rows = all("SELECT id, kind, name, email, phone, subject, body, created_at FROM messages $where ORDER BY id DESC LIMIT $per OFFSET " . (($page - 1) * $per), $params);
json_out(['messages' => $rows, 'page' => $page, 'pages' => max(1, (int) ceil($total / $per)), 'total' => $total]);
