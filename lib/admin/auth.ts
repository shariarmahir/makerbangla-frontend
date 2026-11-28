import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { adminEmail, DEMO_EMPLOYEE } from "./admin-account";
import { demoOpen } from "./demo";
import { readDb } from "./db";
import { SESSION_COOKIE, SESSION_TTL, signSession, verifySession, type SessionPayload } from "./session";
import { sections, type Section, type User } from "./types";
import { backendRequest, hasBackend } from "@/lib/backend";
import { cache } from "react";

/** Access check used by pages (redirect) and server actions (throw). Finance/team/settings-admin are admin-only. */
export const canAccess = (user: User, area: Section | "admin") => user.role === "admin" || (area !== "admin" && user.access.includes(area));

export const getUser = cache(async (): Promise<User | null> => {
  await connection(); // session expiry depends on the current time: always evaluate per request
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (hasBackend()) {
    if (!token) return null;
    const result = await backendRequest<User>("/admin/auth/me", { token });
    return result.ok ? result.data : null;
  }
  if (process.env.NODE_ENV === "production") return null;
  const session = verifySession(token);
  if (!session) return null;
  const db = await readDb();
  if (session.role === "admin") {
    if (session.sub !== "admin" || session.v !== (db.profile.sessionVersion ?? 1)) return null;
    return { id: "admin", role: "admin", name: db.profile.name, title: db.profile.title, email: adminEmail, photo: db.profile.photo, access: Object.keys(sections) as Section[] };
  }
  const e = db.employees.find((x) => x.id === session.sub);
  if (!e || !e.active || e.sessionVersion !== session.v) return null;
  if (e.id === DEMO_EMPLOYEE && e.sample && !demoOpen(db)) return null; // demo closes once real customer data exists
  return { id: e.id, role: "staff", name: e.name, title: e.designation, email: e.email, photo: e.photo, access: e.access.filter((a) => a in sections) };
});

/** For pages: signed-out users go to sign in, users without access go to their dashboard home. */
export async function requireUser(area?: Section | "admin") {
  const user = await getUser();
  if (!user) redirect("/account/team");
  if (area && !canAccess(user, area)) redirect("/dashboard");
  return user;
}

/** For server actions: never trust the client — check the session again on every call. */
export async function assertUser(area?: Section | "admin") {
  const user = await getUser();
  if (!user || (area && !canAccess(user, area))) throw new Error("You don't have access to do that.");
  return user;
}

export async function startSession(p: Omit<SessionPayload, "exp">) {
  await storeTeamToken(signSession(p));
}

export async function storeTeamToken(token: string) {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}
