import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { apiTransportOk } from "@/lib/api-url";
import { clientIp } from "@/lib/rate-limit";
import { engineeringPaths, memberAccessPath, type EngineeringPath, type MemberProfile } from "./profile";

const secure = process.env.NODE_ENV === "production";
export const MEMBER_COOKIE_NAME = secure ? "__Host-mb_member" : "mb_member";
const cookieOptions = { httpOnly: true, sameSite: "lax", secure, path: "/", priority: "high" } as const;
const tokenFormat = /^[\w-]{43}$/;
const profileSchema = z.object({ name: z.string(), email: z.string(), path: z.enum(Object.keys(engineeringPaths) as EngineeringPath[]), discipline: z.string().nullable() });

const sessionSchema = z.object({ token: z.string().regex(tokenFormat), expiresAt: z.iso.datetime() });
const failure = z.object({ ok: z.literal(false), error: z.string(), fields: z.record(z.string(), z.string()).optional() });
type ApiFailure = z.infer<typeof failure>;
const unavailable: ApiFailure = { ok: false, error: "Account services are temporarily unavailable. Please try again." };

export async function requestAccount<T extends z.ZodType>(path: string, schema: T, options: { body?: object; form?: FormData; token?: string; method?: "POST" | "PATCH" | "DELETE" } = {}) {
  const api = process.env.API_URL ?? (process.env.NODE_ENV === "development" ? "http://127.0.0.1:4000" : undefined);
  if (!api) return unavailable;
  try {
    const base = new URL(api);
    if (!apiTransportOk(base)) return unavailable;
    const internalKey = process.env.INTERNAL_API_KEY;
    const response = await fetch(new URL(`/account/${path}`, base), {
      method: options.method ?? (options.body || options.form ? "POST" : "GET"),
      headers: {
        ...(options.body && { "Content-Type": "application/json" }),
        ...(options.token && { Authorization: `Bearer ${options.token}` }),
        ...(internalKey && { "X-Internal-Key": internalKey }),
        ...(internalKey && (options.body || options.form) && { "X-Client-Ip": clientIp(await headers()) }),
      },
      body: options.form ?? (options.body && JSON.stringify(options.body)),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(9500),
    });
    const json: unknown = await response.json();
    if (response.ok) {
      const result = z.object({ ok: z.literal(true), data: schema }).safeParse(json);
      return result.success ? result.data : unavailable;
    }
    const result = failure.safeParse(json);
    return result.success && response.status < 500 ? result.data : unavailable;
  } catch {
    return unavailable;
  }
}

export async function currentToken() {
  const token = (await cookies()).get(MEMBER_COOKIE_NAME)?.value;
  return token && tokenFormat.test(token) ? token : undefined;
}

export async function readMemberSession(token: string | undefined): Promise<MemberProfile | null> {
  if (!token || !tokenFormat.test(token)) return null;
  const result = await requestAccount("me", profileSchema, { token });
  return result.ok ? result.data : null;
}

export const getMember = cache(async () => readMemberSession(await currentToken()));

export async function requireLearningMember(next: string) {
  const member = await getMember();
  if (!member) redirect(memberAccessPath("/account", next));
  return member;
}

export async function authenticateMember(mode: "sign-in" | "sign-up", body: object) {
  const result = await requestAccount(mode, sessionSchema, { body });
  if (!result.ok) return { error: result.error, fields: result.fields };
  const cookieStore = await cookies();
  cookieStore.set(MEMBER_COOKIE_NAME, result.data.token, { ...cookieOptions, expires: new Date(result.data.expiresAt) });
  return null;
}

export async function endMemberSession() {
  const token = await currentToken();
  if (token) await requestAccount("sign-out", z.null(), { method: "POST", token });
  (await cookies()).set(MEMBER_COOKIE_NAME, "", { ...cookieOptions, maxAge: 0 });
}
