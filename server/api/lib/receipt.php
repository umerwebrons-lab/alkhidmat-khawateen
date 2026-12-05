<?php
declare(strict_types=1);

/** Date in Pakistan time, e.g. "06 Dec 2026". Accepts "Y-m-d" or a UTC "Y-m-d H:i:s". */
function pk_date(?string $value): string
{
    if (!$value) return '';
    if (strlen($value) === 10) return date('d M Y', strtotime($value . ' 12:00:00'));
    $dt = new DateTime($value, new DateTimeZone('UTC'));
    $dt->setTimezone(new DateTimeZone('Asia/Karachi'));
    return $dt->format('d M Y');
}

/** One-page PDF: an official receipt once received, otherwise a pledge summary that says it is not a receipt. */
function receipt_pdf(array $d): string
{
    $received = $d['status'] === 'received';
    $brand = '#0060AE';
    $navy = '#011d36';
    $muted = '#566475';
    $line = '#dfe7f0';
    $L = 48;
    $R = MiniPdf::W - 48;
    $W = $R - $L;

    $pdf = new MiniPdf($received ? "Donation receipt {$d['receipt_no']}" : "Pledge summary {$d['ref']}");

    // Brand bars
    $pdf->rect(0, 0, MiniPdf::W, 7, $brand);
    $pdf->rect(0, 7, MiniPdf::W, 2, '#d6a23c');

    // Header: logo + document title
    $pdf->jpeg(AKT_ROOT . '/assets/logo.jpg', $L, 30, 92);
    $pdf->text($R, 34, $received ? 'DONATION RECEIPT' : 'PLEDGE SUMMARY', 20, true, $navy, 'right');
    $y = 62;
    $meta = $received
        ? [['Receipt no.', $d['receipt_no']], ['Reference', $d['ref']], ['Date received', pk_date($d['received_at'])]]
        : [['Reference', $d['ref']], ['Pledged on', pk_date($d['created_at'])], ['Status', 'Awaiting payment']];
    foreach ($meta as [$k, $v]) {
        $pdf->text($R - 130, $y, $k, 9, false, $muted, 'right');
        $pdf->text($R, $y, (string) $v, 9.5, true, $navy, 'right');
        $y += 15;
    }

    $y = 116;
    $pdf->line($L, $y, $R, $y, $line, 1);

    // From / to
    $y += 18;
    $pdf->text($L, $y, 'FROM', 8, true, $brand);
    $pdf->text($L + $W / 2 + 10, $y, $received ? 'RECEIVED WITH THANKS FROM' : 'PLEDGED BY', 8, true, $brand);
    $y += 14;
    $col = $W / 2 - 10;
    $left = [
        [(string) cfg('org.name'), true],
        ['NTN ' . cfg('org.ntn'), false],
        ['Helpline ' . cfg('org.phone'), false],
        [(string) cfg('org.email'), false],
        [(string) cfg('org.website'), false],
    ];
    $right = array_values(array_filter([
        [$d['donor_name'], true],
        [$d['donor_email'], false],
        [$d['donor_phone'] ? (string) $d['donor_phone'] : '', false],
    ], fn($r) => $r[0] !== ''));
    $yl = $y;
    foreach ($left as [$t, $b]) { $yl = $pdf->para($L, $yl, $t, $b ? 11 : 9.5, $col, $b, $b ? $navy : $muted, 1.5); }
    $yr = $y;
    foreach ($right as [$t, $b]) { $yr = $pdf->para($L + $W / 2 + 10, $yr, $t, $b ? 11 : 9.5, $col, $b, $b ? $navy : $muted, 1.5); }
    $y = max($yl, $yr) + 20;

    // Item table
    $pdf->rect($L, $y, $W, 26, '#eef5fc');
    $pdf->text($L + 14, $y + 9, 'DESCRIPTION', 8, true, $brand);
    $pdf->text($L + $W * 0.58, $y + 9, 'PAYMENT METHOD', 8, true, $brand);
    $pdf->text($R - 14, $y + 9, 'AMOUNT', 8, true, $brand, 'right');
    $y += 38;
    $amount = 'PKR ' . number_format((int) $d['amount']);
    $pdf->text($L + 14, $y, $d['cause_name'], 11, true, $navy);
    $pdf->text($L + $W * 0.58, $y, PAY_METHODS[$d['method']] ?? $d['method'], 10, false, $navy);
    $pdf->text($R - 14, $y, $amount, 11, true, $navy, 'right');
    $sub = $y + 16;
    $yGift = $d['gift_label'] ? $pdf->para($L + 14, $sub, $d['gift_label'], 9.5, $W * 0.5, false, $muted) : $sub;
    $yRef = $sub;
    if ($received && $d['payment_ref']) $yRef = $pdf->para($L + $W * 0.58, $sub, 'Ref: ' . $d['payment_ref'], 8.5, $W * 0.24, false, $muted);
    $y = max($yGift, $yRef) + 6;
    $pdf->line($L, $y, $R, $y, $line, 1);

    // Total
    $y += 16;
    $boxW = 230;
    $pdf->rect($R - $boxW, $y, $boxW, 54, $navy);
    $pdf->text($R - $boxW + 16, $y + 12, $received ? 'TOTAL RECEIVED' : 'AMOUNT PLEDGED', 8, true, '#9fd0ff');
    $pdf->text($R - 16, $y + 26, $amount, 18, true, '#ffffff', 'right');
    $pdf->text($L, $y + 10, 'Amount in words', 8, true, $muted);
    $pdf->para($L, $y + 24, amount_words((int) $d['amount']) . ' rupees only', 10, $W - $boxW - 24, true, $navy);
    $y += 80;

    // Status / instructions
    if ($received) {
        $lines = ['Payment received on ' . pk_date($d['received_at']) . ' by ' . strtolower(PAY_METHODS[$d['method']] ?? $d['method']) . '.'];
        if (stripos($d['cause_name'], 'zakat') !== false) $lines[] = 'Accepted as Zakat. It is kept in a separate fund and spent only on eligible recipients.';
        $lines[] = 'Thank you for standing with women and families across Pakistan. May Allah accept your generosity.';
        $pdf->rect($L, $y, 4, 18 + count($lines) * 15, $brand);
        $yy = $y + 8;
        foreach ($lines as $l) { $yy = $pdf->para($L + 16, $yy, $l, 10, $W - 20, false, $navy); }
    } else {
        $h = 108;
        $pdf->rect($L, $y, $W, $h, '#fff8e8', '#d6a23c', 1);
        $pdf->text($L + 16, $y + 14, 'This is a pledge, not a receipt. No payment has been received yet.', 10.5, true, '#7a5410');
        $yy = $pdf->para($L + 16, $y + 34, 'To complete your gift, transfer the amount to: ' . cfg('org.bank'), 9.5, $W - 32, false, $navy);
        $yy = $pdf->para($L + 16, $yy + 2, 'Quote reference ' . $d['ref'] . ' and share your transfer receipt with us on ' . cfg('org.phone') . ' or ' . cfg('org.email') . '. Once it arrives, your official receipt will be available in your account.', 9.5, $W - 32, false, $navy);
    }

    // Footer
    $fy = MiniPdf::H - 70;
    $pdf->line($L, $fy, $R, $fy, $line, 1);
    $pdf->para($L, $fy + 12, 'This document was generated by the Alkhidmat Khawateen website and needs no signature. To verify it, call '
        . cfg('org.phone') . ' and quote ' . ($received ? 'receipt no. ' . $d['receipt_no'] : 'reference ' . $d['ref']) . '.', 8, $W, false, $muted);
    $pdf->text(MiniPdf::W / 2, MiniPdf::H - 30, cfg('org.name') . ' · NTN ' . cfg('org.ntn'), 8, true, $brand, 'center');

    return $pdf->output();
}
