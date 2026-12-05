// npm run dev:api : runs the PHP API locally on http://127.0.0.1:8787 (Vite proxies /api to it).
// Uses SQLite (server/api/_data/dev.sqlite) and writes emails to server/api/_data/mail.log.
// Options: --port=8787  --fresh (delete the local database first)
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { phpArgs } from "./php-args.mjs";

const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}`));
const port = (arg("port") || "--port=8787").split("=")[1];
const data = path.resolve("server/api/_data");

if (arg("fresh")) fs.rmSync(data, { recursive: true, force: true });
fs.mkdirSync(data, { recursive: true });

const child = spawn("php", [...phpArgs(), "-S", `127.0.0.1:${port}`, "-t", "server"], {
  stdio: "inherit",
  env: { ...process.env, AKT_DEV: "1" },
});
console.log(`PHP API → http://127.0.0.1:${port}/api/  (emails: server/api/_data/mail.log)`);
child.on("exit", (code) => process.exit(code ?? 0));
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => child.kill());
