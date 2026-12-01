// `npm run hash-password` — prints a scrypt hash for OWNER_PASSWORD_HASH / ADMIN_PASSWORD_HASH.
// Same format as lib/admin/session.ts and the backend (scrypt:<salt hex>:<hash hex>). The password is never stored.
import { randomBytes, scrypt } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { promisify } from "node:util";

const rl = createInterface({ input: process.stdin, output: process.stdout });
const password = (process.argv[2] ?? (await rl.question("Password (at least 10 characters): "))).trim();
rl.close();
if (password.length < 10) {
  console.error("Use at least 10 characters.");
  process.exit(1);
}
const salt = randomBytes(16);
const hash = await promisify(scrypt)(password, salt, 32);
console.log(`scrypt:${salt.toString("hex")}:${hash.toString("hex")}`);
