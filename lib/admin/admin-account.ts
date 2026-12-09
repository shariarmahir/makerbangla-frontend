import "server-only";

/**
 * Super admin sign-in. Two super admins share the owner seat (user id "admin", full access), each with their own
 * email, password, profile and sessions:
 *
 * - `admin` — the developer account: ADMIN_EMAIL / ADMIN_PASSWORD_HASH. In development it works with no environment
 *   variables (a default email and salted scrypt hash below); in production ADMIN_PASSWORD_HASH is required.
 * - `owner` — the shop owner (the client): OWNER_EMAIL / OWNER_PASSWORD_HASH / OWNER_NAME. Exists only when both
 *   email and hash are set. Make a hash with `npm run hash-password`.
 *
 * A password changed in Settings (stored hashed in the dashboard store) wins over the environment value.
 */
export const adminEmail = (process.env.ADMIN_EMAIL || "kandari.super@gmail.com").trim().toLowerCase();

/**
 * The built-in default hash is a development convenience only: it is public (it is in this file), so a production
 * server refuses it — set ADMIN_PASSWORD_HASH there (or change the password in Settings, which stores its own hash).
 * The production fallback is a well-formed hash no password matches, so sign-in still costs the same work.
 */
const DEV_DEFAULT_HASH = "scrypt:d6a9a397d1acaea60692b974d8da926d:a18b552ae0d311d8a5e9a3e9b4f3160f011ba2a504d8b702244bb99c17d97e14";
const LOCKED_HASH = "scrypt:00000000000000000000000000000000:0000000000000000000000000000000000000000000000000000000000000000";
export const adminPasswordHash =
  process.env.ADMIN_PASSWORD_HASH?.trim() || (process.env.NODE_ENV === "production" ? LOCKED_HASH : DEV_DEFAULT_HASH);

export type SuperAdminKey = "admin" | "owner";
export type SuperAdminAccount = { key: SuperAdminKey; email: string; passwordHash: string; defaultName?: string };

const HASH = /^scrypt:[0-9a-f]{32}:[0-9a-f]{64}$/;
const ownerEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();
const ownerHash = process.env.OWNER_PASSWORD_HASH?.trim();

export const superAdmins: SuperAdminAccount[] = [
  { key: "admin", email: adminEmail, passwordHash: adminPasswordHash },
  ...(ownerEmail && ownerHash && HASH.test(ownerHash) && ownerEmail !== adminEmail
    ? [{ key: "owner" as const, email: ownerEmail, passwordHash: ownerHash, defaultName: process.env.OWNER_NAME?.trim() || "MakerBangla Owner" }]
    : []),
];

export const superAdminByKey = (key: string) => superAdmins.find((a) => a.key === key);
export const superAdminByEmail = (email: string) => superAdmins.find((a) => a.email === email);

/** The sample employee behind the sign-in page's one-click demo. It disappears with Settings → "Clear sample data". */
export const DEMO_EMPLOYEE = "emp_tanvir";
