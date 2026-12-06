import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import tls from "node:tls";

// Windows PHP from winget ships without a php.ini, so switch on the extensions the API needs.
// It has no CA certificates either, so HTTPS calls (Turnstile, Google) would fail: hand it Node's
// bundled Mozilla root certificates. Hosting providers (Hostinger) configure both already.
export function phpArgs() {
  if (process.platform !== "win32") return [];
  const bin = execFileSync("php", ["-r", "echo PHP_BINARY;"]).toString().trim();
  const ext = path.join(path.dirname(bin), "ext");
  const ca = path.join(fs.realpathSync.native(os.tmpdir()), "akt-php-cacert.pem"); // long path: no "~"
  if (!fs.existsSync(ca)) fs.writeFileSync(ca, tls.rootCertificates.join("\n"));
  return [
    "-d", `extension_dir=${ext}`,
    ...["pdo_sqlite", "pdo_mysql", "curl", "openssl", "mbstring", "gd", "exif", "fileinfo"].flatMap((e) => ["-d", `extension=${e}`]),
    "-d", `curl.cainfo="${ca}"`, // quoted: the ini parser chokes on "~" in short Windows paths
    "-d", `openssl.cafile="${ca}"`,
  ];
}
