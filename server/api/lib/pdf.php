<?php
declare(strict_types=1);

/**
 * Minimal PDF writer: A4 pages, Helvetica / Helvetica-Bold (built into every PDF reader),
 * filled rectangles, lines, JPEG images. No external libraries, so it runs on any shared host.
 * Coordinates are in points from the TOP-LEFT corner.
 */
final class MiniPdf
{
    public const W = 595.28;
    public const H = 841.89;

    private array $pages = [];
    private string $page = '';
    private array $images = [];

    // Adobe AFM widths (1/1000 em) for ASCII 32..126
    private const HELV = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
    private const HELVB = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];

    public function __construct(private string $title = 'Document')
    {
        $this->addPage();
    }

    public function addPage(): void
    {
        if ($this->page !== '') $this->pages[] = $this->page;
        $this->page = '';
    }

    private static function n(float $v): string
    {
        return rtrim(rtrim(sprintf('%.2F', $v), '0'), '.');
    }

    private static function rgb(string $hex): string
    {
        $hex = ltrim($hex, '#');
        return implode(' ', array_map(fn($i) => self::n(hexdec(substr($hex, $i, 2)) / 255), [0, 2, 4]));
    }

    private static function enc(string $s): string
    {
        $s = mb_convert_encoding($s, 'Windows-1252', 'UTF-8');
        return strtr($s, ['\\' => '\\\\', '(' => '\\(', ')' => '\\)', "\r" => '', "\n" => ' ']);
    }

    public function textWidth(string $s, float $size, bool $bold = false): float
    {
        $table = $bold ? self::HELVB : self::HELV;
        $bytes = mb_convert_encoding($s, 'Windows-1252', 'UTF-8');
        $w = 0;
        for ($i = 0, $len = strlen($bytes); $i < $len; $i++) {
            $c = ord($bytes[$i]);
            $w += ($c >= 32 && $c <= 126) ? $table[$c - 32] : ([0xB7 => 278, 0x95 => 350, 0x96 => 556, 0x97 => 1000][$c] ?? 556);
        }
        return $w * $size / 1000;
    }

    /** Text with its top at $y. $align: left | right | center (relative to $x). */
    public function text(float $x, float $y, string $s, float $size = 10, bool $bold = false, string $color = '#0b1a2b', string $align = 'left'): void
    {
        $w = $this->textWidth($s, $size, $bold);
        if ($align === 'right') $x -= $w;
        if ($align === 'center') $x -= $w / 2;
        $baseline = self::H - $y - $size * 0.78;
        $this->page .= sprintf(
            "BT /%s %s Tf %s rg %s %s Td (%s) Tj ET\n",
            $bold ? 'F2' : 'F1', self::n($size), self::rgb($color), self::n($x), self::n($baseline), self::enc($s)
        );
    }

    /** Splits text into lines no wider than $maxW. */
    public function wrap(string $s, float $size, float $maxW, bool $bold = false): array
    {
        $lines = [];
        $line = '';
        foreach (preg_split('/\s+/', trim($s)) as $word) {
            $try = $line === '' ? $word : "$line $word";
            if ($line !== '' && $this->textWidth($try, $size, $bold) > $maxW) {
                $lines[] = $line;
                $line = $word;
            } else {
                $line = $try;
            }
        }
        if ($line !== '') $lines[] = $line;
        return $lines;
    }

    /** Writes wrapped text and returns the y below it. */
    public function para(float $x, float $y, string $s, float $size, float $maxW, bool $bold = false, string $color = '#0b1a2b', float $lead = 1.45): float
    {
        foreach ($this->wrap($s, $size, $maxW, $bold) as $l) {
            $this->text($x, $y, $l, $size, $bold, $color);
            $y += $size * $lead;
        }
        return $y;
    }

    public function rect(float $x, float $y, float $w, float $h, ?string $fill = null, ?string $stroke = null, float $lineW = 0.8): void
    {
        $ops = '';
        if ($fill) $ops .= self::rgb($fill) . " rg\n";
        if ($stroke) $ops .= self::rgb($stroke) . ' RG ' . self::n($lineW) . " w\n";
        $ops .= sprintf("%s %s %s %s re %s\n", self::n($x), self::n(self::H - $y - $h), self::n($w), self::n($h), $fill && $stroke ? 'B' : ($fill ? 'f' : 'S'));
        $this->page .= $ops;
    }

    public function line(float $x1, float $y1, float $x2, float $y2, string $color = '#e3eaf2', float $width = 0.8): void
    {
        $this->page .= sprintf(
            "%s RG %s w %s %s m %s %s l S\n",
            self::rgb($color), self::n($width), self::n($x1), self::n(self::H - $y1), self::n($x2), self::n(self::H - $y2)
        );
    }

    /** JPEG at ($x,$y) with width $w; height follows the image's proportions. Returns the height. */
    public function jpeg(string $file, float $x, float $y, float $w): float
    {
        $info = @getimagesize($file);
        if (!$info || $info[2] !== IMAGETYPE_JPEG) return 0;
        $key = 'Im' . (count($this->images) + 1);
        $this->images[$key] = ['data' => file_get_contents($file), 'w' => $info[0], 'h' => $info[1], 'ch' => $info['channels'] ?? 3];
        $h = $w * $info[1] / $info[0];
        $this->page .= sprintf("q %s 0 0 %s %s %s cm /%s Do Q\n", self::n($w), self::n($h), self::n($x), self::n(self::H - $y - $h), $key);
        return $h;
    }

    public function output(): string
    {
        $pages = $this->pages;
        $pages[] = $this->page;
        $objs = [];
        $objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
        $objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
        $objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
        $next = 5;
        $xobj = [];
        foreach ($this->images as $key => $img) {
            $cs = $img['ch'] === 1 ? '/DeviceGray' : ($img['ch'] === 4 ? '/DeviceCMYK' : '/DeviceRGB');
            $objs[$next] = "<< /Type /XObject /Subtype /Image /Width {$img['w']} /Height {$img['h']} /ColorSpace $cs"
                . " /BitsPerComponent 8 /Filter /DCTDecode /Length " . strlen($img['data']) . " >>\nstream\n{$img['data']}\nendstream";
            $xobj[] = "/$key $next 0 R";
            $next++;
        }
        $resources = '<< /Font << /F1 3 0 R /F2 4 0 R >>' . ($xobj ? ' /XObject << ' . implode(' ', $xobj) . ' >>' : '') . ' >>';
        $kids = [];
        foreach ($pages as $content) {
            $stream = function_exists('gzcompress') ? gzcompress($content) : $content;
            $filter = function_exists('gzcompress') ? ' /Filter /FlateDecode' : '';
            $objs[$next] = "<< /Length " . strlen($stream) . "$filter >>\nstream\n$stream\nendstream";
            $objs[$next + 1] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' . self::n(self::W) . ' ' . self::n(self::H) . "] /Resources $resources /Contents $next 0 R >>";
            $kids[] = ($next + 1) . ' 0 R';
            $next += 2;
        }
        $objs[2] = '<< /Type /Pages /Kids [' . implode(' ', $kids) . '] /Count ' . count($kids) . ' >>';
        $objs[$next] = '<< /Title (' . self::enc($this->title) . ') /Producer (Alkhidmat Khawateen website) /CreationDate (D:' . gmdate('YmdHis') . "Z) >>";
        $info = $next;
        ksort($objs);

        $out = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";
        $offsets = [];
        foreach ($objs as $num => $body) {
            $offsets[$num] = strlen($out);
            $out .= "$num 0 obj\n$body\nendobj\n";
        }
        $xref = strlen($out);
        $size = max(array_keys($objs)) + 1;
        $out .= "xref\n0 $size\n0000000000 65535 f \n";
        for ($i = 1; $i < $size; $i++) $out .= sprintf("%010d 00000 n \n", $offsets[$i] ?? 0);
        $out .= "trailer\n<< /Size $size /Root 1 0 R /Info $info 0 R >>\nstartxref\n$xref\n%%EOF\n";
        return $out;
    }
}
