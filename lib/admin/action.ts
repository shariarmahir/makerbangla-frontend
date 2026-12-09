import "server-only";
import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { assertUser } from "./auth";
import type { CatalogItem, DashOrder, Quote, Section, User } from "./types";
import { backendRequest, hasBackend } from "@/lib/backend";
import { SESSION_COOKIE } from "./session";
import { readDb } from "./db";
import { ownerSeat } from "@/lib/admin/super-admin";

export type Result<T = null> = { ok: true; data: T } | { ok: false; error: string };

export async function teamRequest<T>(path: string, options: { body?: unknown; method?: string } = {}) {
  // Ids from the browser are put into these paths; a "." or ".." segment would let one walk to another route.
  const segments = path.split("?")[0].split("/").map((part) => { try { return decodeURIComponent(part); } catch { return ".."; } });
  if (segments.some((part) => part === "." || part === ".." || part.includes("/") || part.includes("\\"))) {
    return { ok: false, error: "Something went wrong. Please try again.", status: 400 } as const;
  }
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return { ok: false, error: "Sign in to continue.", status: 401 } as const;
  return backendRequest<T>(`/admin${path}`, { ...options, token });
}

export async function teamMutation<T>(path: string, body?: unknown, method = "POST"): Promise<Result<T>> {
  const result = await teamRequest<T>(path, { body, method });
  if (result.ok) refresh();
  return result;
}

export async function teamData<T>(path: string): Promise<T> {
  const result = await teamRequest<T>(path);
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

export async function orderWorkspace() {
  type Workspace = {
    orders: DashOrder[];
    quotes: Quote[];
    products: Pick<CatalogItem, "slug" | "name" | "sku" | "price" | "stock">[];
    team: { id: string; name: string; photo?: string }[];
  };
  if (hasBackend()) return teamData<Workspace>("/order-workspace");
  const db = await readDb();
  return {
    orders: db.orders,
    quotes: db.quotes,
    products: db.products.filter((p) => p.active).map(({ slug, name, sku, price, stock }) => ({ slug, name, sku, price, stock })),
    team: [ownerSeat(db), ...db.employees.filter((e) => e.active && e.access.includes("orders")).map(({ id, name, photo }) => ({ id, name, photo }))],
  };
}

/**
 * Wraps every dashboard mutation: re-checks the session and access, validates input with the schema,
 * runs the change, refreshes the router, and turns any failure into a friendly error (no stack traces leak).
 */
export async function run<S extends z.ZodType, T>(area: Section | "admin" | null, schema: S, input: unknown, fn: (data: z.infer<S>, user: User) => Promise<T> | T): Promise<Result<T>> {
  try {
    const user = await assertUser(area ?? undefined);
    const parsed = schema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the form." };
    const data = await fn(parsed.data, user);
    refresh();
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: e instanceof UserError || (e instanceof Error && e.message.startsWith("You don't have access")) ? e.message : "Something went wrong. Please try again." };
  }
}

/** An error whose message is safe to show to the user. */
export class UserError extends Error {}

// Shared field schemas
export const str = (max: number, min = 0, label = "This field") =>
  z.string().trim().max(max, `${label} is too long.`).min(min, min ? `${label} is required.` : undefined);
export const money = z.coerce.number().int("Use whole taka.").min(0, "Amount can't be negative.").max(100_000_000);
export const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date.");
export const idOf = z.string().regex(/^[\w-]{1,40}$/);
export const mediaOrPath = z.string().regex(/^\/(media|images)\/[\w./-]{1,160}$/, "Choose an image.").refine((s) => !s.includes(".."), "Invalid image path.");
