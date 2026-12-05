<?php
declare(strict_types=1);

const PAY_METHODS = [
    'card' => 'Debit / Credit Card',
    'bank' => 'Bank Transfer',
    'jazzcash' => 'JazzCash',
    'easypaisa' => 'EasyPaisa',
    'cash' => 'Cash',
    'cheque' => 'Cheque',
];
const DONATION_STATUSES = ['pledged', 'received', 'cancelled'];
const MAX_AMOUNT = 100000000; // PKR 100 million: anything larger is a typo

/** Short reference donors can quote, e.g. AKT-261206-7KQ3. */
function new_ref(): string
{
    $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for ($i = 0; $i < 10; $i++) {
        $s = '';
        for ($j = 0; $j < 4; $j++) $s .= $alphabet[random_int(0, strlen($alphabet) - 1)];
        $ref = 'AKT-' . gmdate('ymd') . '-' . $s;
        if (!one('SELECT id FROM donations WHERE ref = ?', [$ref])) return $ref;
    }
    throw new RuntimeException('Could not create a unique reference');
}

/** Next official receipt number for the year of $date, e.g. AKT-R-2026-00042. */
function next_receipt_no(string $date): string
{
    $year = substr($date, 0, 4);
    $last = one('SELECT receipt_no FROM donations WHERE receipt_no LIKE ? ORDER BY receipt_no DESC LIMIT 1', ["AKT-R-$year-%"]);
    $n = $last ? ((int) substr($last['receipt_no'], -5)) + 1 : 1;
    return sprintf('AKT-R-%s-%05d', $year, $n);
}

function valid_date(string $d): bool
{
    $dt = DateTime::createFromFormat('Y-m-d', $d);
    return $dt && $dt->format('Y-m-d') === $d && $d <= gmdate('Y-m-d', time() + 86400) && $d >= '2000-01-01';
}

/** Shape of a donation sent to the browser. */
function public_donation(array $d, bool $staff = false): array
{
    $out = [
        'id' => (int) $d['id'],
        'ref' => $d['ref'],
        'receiptNo' => $d['status'] === 'received' ? $d['receipt_no'] : null,
        'causeId' => $d['cause_id'],
        'cause' => $d['cause_name'],
        'gift' => $d['gift_label'],
        'amount' => (int) $d['amount'],
        'method' => $d['method'],
        'methodLabel' => PAY_METHODS[$d['method']] ?? $d['method'],
        'status' => $d['status'],
        'anonymous' => (bool) $d['anonymous'],
        'source' => $d['source'],
        'paymentRef' => $d['payment_ref'],
        'receivedAt' => $d['received_at'],
        'createdAt' => $d['created_at'],
    ];
    if ($staff) {
        $out += [
            'donorName' => $d['donor_name'],
            'donorEmail' => $d['donor_email'],
            'donorPhone' => $d['donor_phone'],
            'message' => $d['message'],
            'staffNote' => $d['staff_note'],
            'userId' => $d['user_id'] ? (int) $d['user_id'] : null,
        ];
    }
    return $out;
}

/** Validated fields shared by the public pledge form and the admin "record donation" form. */
function donation_fields(array $b): array
{
    $causeId = str_in($b, 'causeId', 60);
    $cause = str_in($b, 'cause', 120);
    $amount = $b['amount'] ?? 0;
    $method = str_in($b, 'method', 20);
    if (!preg_match('/^[a-z0-9-]{2,60}$/', $causeId) || $cause === '') fail('Please choose a cause.', 422, 'cause');
    if (!is_int($amount) && !(is_string($amount) && ctype_digit($amount))) fail('Please enter the amount in whole rupees.', 422, 'amount');
    $amount = (int) $amount;
    if ($amount < 100) fail('The smallest amount we can record is PKR 100.', 422, 'amount');
    if ($amount > MAX_AMOUNT) fail('Please check the amount; it looks too large.', 422, 'amount');
    if (!isset(PAY_METHODS[$method])) fail('Please choose a payment method.', 422, 'method');
    return [
        'cause_id' => $causeId,
        'cause_name' => $cause,
        'gift_label' => str_in($b, 'gift', 160) ?: null,
        'amount' => $amount,
        'method' => $method,
    ];
}

/** "Twenty-five thousand" style words for receipts. */
function amount_words(int $n): string
{
    $ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
        'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
    $tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
    $chunk = function (int $x) use ($ones, $tens): string {
        $w = [];
        if ($x >= 100) { $w[] = $ones[intdiv($x, 100)] . ' hundred'; $x %= 100; }
        if ($x >= 20) { $w[] = $tens[intdiv($x, 10)] . ($x % 10 ? '-' . $ones[$x % 10] : ''); }
        elseif ($x > 0) { $w[] = $ones[$x]; }
        return implode(' ', $w);
    };
    if ($n === 0) return 'Zero';
    $parts = [];
    foreach ([[1000000000, 'billion'], [1000000, 'million'], [1000, 'thousand'], [1, '']] as [$size, $name]) {
        if ($n >= $size) {
            $parts[] = trim($chunk(intdiv($n, $size)) . ' ' . $name);
            $n %= $size;
        }
    }
    return ucfirst(implode(' ', $parts));
}
