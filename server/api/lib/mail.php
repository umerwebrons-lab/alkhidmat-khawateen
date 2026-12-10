<?php
declare(strict_types=1);

/** Plain-text email via PHP mail(). In development it is written to a log file instead. */
function send_mail(string $to, string $subject, string $text, ?string $replyTo = null): bool
{
    $subject = trim(preg_replace('/[\r\n\t]+/', ' ', $subject) ?? ''); // one line: no extra headers
    $log = cfg('mail_log');
    if ($log) {
        $entry = "----- " . now() . "\nTo: $to\nSubject: $subject\n\n$text\n";
        return file_put_contents($log, $entry, FILE_APPEND | LOCK_EX) !== false;
    }
    $from = (string) cfg('mail_from');
    $org = (string) cfg('org.name', 'Alkhidmat Khawateen');
    $headers = [
        'From: ' . mb_encode_mimeheader($org, 'UTF-8') . " <$from>",
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: 8bit',
    ];
    if ($replyTo && valid_email($replyTo)) $headers[] = "Reply-To: $replyTo";
    $ok = @mail($to, mb_encode_mimeheader($subject, 'UTF-8'), $text, implode("\r\n", $headers), '-f' . $from);
    if (!$ok) error_log("[akt-api] mail() failed for $to: $subject");
    return $ok;
}

function app_link(string $path): string
{
    return rtrim((string) cfg('app_url'), '/') . $path;
}

function mail_footer(): string
{
    return "\n\n" . cfg('org.name') . "\nHelpline " . cfg('org.phone') . " · " . cfg('org.email');
}
