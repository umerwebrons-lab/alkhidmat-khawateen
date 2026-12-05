<?php
// php scripts/test-google.php : checks the Google ID-token rules without calling Google.
declare(strict_types=1);
$GLOBALS['AKT_CONFIG'] = [];
require __DIR__ . '/../server/api/lib/http.php';
require __DIR__ . '/../server/api/lib/google.php';

$cid = 'test-client.apps.googleusercontent.com';
$good = ['aud' => $cid, 'iss' => 'https://accounts.google.com', 'exp' => (string) (time() + 600),
    'email_verified' => 'true', 'sub' => '1234567890', 'email' => 'donor@example.com', 'name' => 'Donor'];
$cases = [
    'valid token accepted' => [$good, true],
    'issuer without https accepted' => [['iss' => 'accounts.google.com'] + $good, true],
    'token for another site rejected' => [['aud' => 'other.apps.googleusercontent.com'] + $good, false],
    'expired token rejected' => [['exp' => (string) (time() - 5)] + $good, false],
    'unverified email rejected' => [['email_verified' => 'false'] + $good, false],
    'foreign issuer rejected' => [['iss' => 'https://evil.example'] + $good, false],
    'missing subject rejected' => [['sub' => ''] + $good, false],
];
$fails = 0;
foreach ($cases as $name => [$claims, $expect]) {
    $ok = google_claims_ok($claims, $cid) !== null;
    echo ($ok === $expect ? '  ✓ ' : '  ✗ ') . $name . "\n";
    if ($ok !== $expect) $fails++;
}
// Network failures and malformed tokens never sign anyone in
$down = verify_google_token('a.b.c', $cid, fn() => [500, '']);
$junk = verify_google_token('not-a-jwt', $cid, fn() => [200, json_encode($good)]);
echo ($down === null ? '  ✓ ' : '  ✗ ') . "Google unreachable: no sign-in\n";
echo ($junk === null ? '  ✓ ' : '  ✗ ') . "malformed token rejected before any request\n";
if ($down !== null || $junk !== null) $fails++;
$fine = verify_google_token('a.b.c', $cid, fn() => [200, json_encode($good)]);
echo ($fine && $fine['email'] === 'donor@example.com' ? '  ✓ ' : '  ✗ ') . "verified token returns the donor's email\n";
if (!$fine) $fails++;

echo $fails ? "\nGOOGLE TESTS FAILED: $fails\n" : "\nALL GOOGLE TOKEN TESTS PASSED\n";
exit($fails ? 1 : 0);
