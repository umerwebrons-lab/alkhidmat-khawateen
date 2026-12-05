<?php
// GET ?id=: PDF receipt (received) or pledge summary (pledged) for one of the donor's own donations.
require dirname(__DIR__) . '/_bootstrap.php';
require __DIR__ . '/../lib/pdf.php';
require __DIR__ . '/../lib/receipt.php';
require_method('GET');
$u = require_user();

$id = (int) ($_GET['id'] ?? 0);
$d = $id ? one('SELECT * FROM donations WHERE id = ?', [$id]) : null;
if (!$d || ((int) $d['user_id'] !== (int) $u['id'] && !is_admin($u))) fail('Donation not found.', 404);
if ($d['status'] === 'cancelled') fail('This pledge was cancelled, so there is no document for it.', 410);

$pdf = receipt_pdf($d);
$name = ($d['status'] === 'received' ? 'Receipt-' . $d['receipt_no'] : 'Pledge-' . $d['ref']) . '.pdf';
header('Content-Type: application/pdf');
header('Content-Disposition: attachment; filename="' . $name . '"');
header('Content-Length: ' . strlen($pdf));
echo $pdf;
