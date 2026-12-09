"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { endSession, startSession, storeTeamToken } from "./auth";
import { backendRequest, hasBackend } from "@/lib/backend";
import { log, mutate, readDb } from "./db";
import { superAdminByEmail } from "./admin-account";
import { profileOf, storedHash } from "./super-admin";
import { sessionReady, verifyPassword } from "./session";
import { clientIp, limiter } from "@/lib/rate-limit";
import { demoEmployee } from "./demo";

/** `id` is echoed back so the form keeps what was typed (React resets forms after an action). */
export type SignInState = { error?: string; id?: string } | null;

// Brakes on password guessing (per server instance), counting failures only: 8 / 10 min per IP; 10 / 15 min per
// account from one IP (a stranger can't lock the owner out from elsewhere); 100 / hour per account from all IPs.
const byIp = limiter("signin-ip", 8, 10 * 60_000);
const byIpId = limiter("signin-ip-id", 10, 15 * 60_000);
const byId = limiter("signin-id", 100, 60 * 60_000);
const DUMMY = "scrypt:00000000000000000000000000000000:0000000000000000000000000000000000000000000000000000000000000000";

export async function signIn(_: SignInState, form: FormData): Promise<SignInState> {
  const ip = clientIp(await headers());
  const now = Date.now();
  const id = String(form.get("id") ?? "").trim().toLowerCase().slice(0, 254);
  if (byIp.blocked(ip, now) || byIpId.blocked(`${ip}|${id}`, now) || byId.blocked(id, now)) return { id, error: "Too many attempts. Please wait a few minutes and try again." };

  const password = String(form.get("password") ?? "").slice(0, 200);
  if (!id || !password) return { id, error: "Enter your email or username and password." };
  if (hasBackend()) {
    const result = await backendRequest<{ token: string }>("/admin/auth/sign-in", { body: { id, password } });
    if (!result.ok) return { id, error: result.error };
    await storeTeamToken(result.data.token);
    redirect("/dashboard");
  }
  if (!sessionReady()) {
    const short = (process.env.SESSION_SECRET?.length ?? 0) > 0;
    return { id, error: short ? "Sign-in isn't configured: SESSION_SECRET must be at least 32 characters. Fix it in the hosting settings and redeploy." : "Sign-in isn't configured on this server yet. Set SESSION_SECRET (32+ characters) and redeploy." };
  }

  const db = await readDb();
  const employee = db.employees.find((e) => e.active && (e.username === id || e.email.toLowerCase() === id));

  const owner = superAdminByEmail(id);
  let ok = false;
  if (owner) {
    ok = await verifyPassword(password, storedHash(db, owner.key));
    if (ok) {
      const profile = profileOf(db, owner.key);
      await startSession({ sub: owner.key, role: "admin", v: profile.sessionVersion ?? 1 });
      await mutate((d) => log(d, profile.name, "signed in"));
    }
  } else if (employee) {
    ok = await verifyPassword(password, employee.passwordHash);
    if (ok) {
      await startSession({ sub: employee.id, role: "staff", v: employee.sessionVersion });
      await mutate((d) => {
        const e = d.employees.find((x) => x.id === employee.id);
        if (e) e.lastLogin = new Date().toISOString();
        log(d, employee.name, "signed in");
      });
    }
  } else {
    await verifyPassword(password, DUMMY); // same work for unknown users, so timing doesn't reveal accounts
  }

  if (!ok) {
    byIp.take(ip, now);
    byIpId.take(`${ip}|${id}`, now);
    byId.take(id, now);
    return { id, error: "That email/username and password don't match." };
  }
  byIp.reset(ip);
  byIpId.reset(`${ip}|${id}`);
  redirect("/dashboard");
}

export async function signOut() {
  await endSession();
  redirect("/account/team");
}

/** One click into the employee dashboard as the sample dispatch employee — only while the store holds no real customer data. */
export async function demoSignIn() {
  if (hasBackend()) {
    const result = await backendRequest<{ token: string }>("/admin/auth/demo", { method: "POST" });
    if (!result.ok) redirect("/account/team");
    await storeTeamToken(result.data.token);
    redirect("/dashboard");
  }
  // The sample-employee demo is a development aid; the live dashboard never opens without a password.
  if (process.env.NODE_ENV === "production") redirect("/account/team");
  const db = await readDb();
  const e = demoEmployee(db);
  if (!e || !sessionReady()) redirect("/account/team");
  await startSession({ sub: e.id, role: "staff", v: e.sessionVersion });
  await mutate((d) => log(d, e.name, "opened the employee demo"));
  redirect("/dashboard");
}
