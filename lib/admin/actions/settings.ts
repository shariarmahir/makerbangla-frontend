"use server";

import { z } from "zod";
import { mediaOrPath, run, str, teamMutation, teamRequest, UserError } from "../action";
import { endSession, startSession, storeTeamToken } from "../auth";
import { hasBackend } from "@/lib/backend";
import { updateTag } from "next/cache";
import { editableProfile, storedHash } from "../super-admin";
import { log, mutate, readDb } from "../db";
import { hashPassword, verifyPassword } from "../session";
import { deliveryTag } from "@/lib/delivery";
import { deliveryIds, maxDeliveryFee, type DeliveryFees } from "@/lib/site";
import { bdt } from "@/lib/utils";

export async function updateProfile(input: unknown) {
  if (hasBackend()) return teamMutation<null>("/settings/profile", input, "PATCH");
  return run(null, z.object({ name: str(80, 2, "Name"), title: str(80, 2, "Title"), photo: z.union([z.literal(""), mediaOrPath]) }), input, (d, user) =>
    mutate((db) => {
      if (user.role === "admin") Object.assign(editableProfile(db, user.account ?? "admin"), { name: d.name, title: d.title, photo: d.photo || undefined });
      else {
        const e = db.employees.find((x) => x.id === user.id);
        if (!e) throw new UserError("Your account no longer exists.");
        e.photo = d.photo || undefined; // name and designation are set by the super admin
      }
      return null;
    }),
  );
}

const passwordSchema = z
  .object({ current: z.string().min(1, "Enter your current password.").max(200), next: z.string().min(10, "Use at least 10 characters.").max(200), confirm: z.string().max(200) })
  .refine((d) => d.next === d.confirm, { message: "The new passwords don't match.", path: ["confirm"] })
  .refine((d) => d.next !== d.current, { message: "Choose a password you haven't used here.", path: ["next"] });

/** Changing the password signs out every other device (session version bump) and keeps this one signed in. */
export async function changePassword(input: unknown) {
  if (hasBackend()) {
    const result = await teamRequest<{ token: string }>("/settings/password", { body: input });
    if (!result.ok) return result;
    await storeTeamToken(result.data.token);
    return { ok: true as const, data: null };
  }
  return run(null, passwordSchema, input, async (d, user) => {
    const db = await readDb();
    const account = user.account ?? "admin";
    const stored = user.role === "admin" ? storedHash(db, account) : db.employees.find((e) => e.id === user.id)?.passwordHash ?? "";
    if (!(await verifyPassword(d.current, stored))) throw new UserError("Your current password isn't right.");
    const hash = await hashPassword(d.next);
    const v = await mutate((db2) => {
      if (user.role === "admin") {
        const profile = editableProfile(db2, account);
        profile.passwordHash = hash;
        profile.sessionVersion = (profile.sessionVersion ?? 1) + 1;
        log(db2, user.name, "changed their password");
        return profile.sessionVersion;
      }
      const e = db2.employees.find((x) => x.id === user.id)!;
      e.passwordHash = hash;
      return ++e.sessionVersion;
    });
    await startSession({ sub: user.role === "admin" ? account : user.id, role: user.role, v });
    return null;
  });
}

export async function signOutEverywhere() {
  if (hasBackend()) {
    const result = await teamRequest<null>("/settings/sign-out-everywhere", { method: "POST" });
    if (result.ok) await endSession();
    return result;
  }
  return run(null, z.null(), null, async (_, user) => {
    await mutate((db) => {
      if (user.role === "admin") {
        const profile = editableProfile(db, user.account ?? "admin");
        profile.sessionVersion = (profile.sessionVersion ?? 1) + 1;
      }
      else db.employees.find((x) => x.id === user.id)!.sessionVersion++;
    });
    await endSession();
    return null;
  });
}

/** Removes every record marked as sample (orders, expenses, leads, sample team, tasks, notes, traffic). */
export async function clearSampleData() {
  if (hasBackend()) {
    const result = await teamMutation<null>("/settings/clear-sample");
    if (result.ok) updateTag("reviews");
    return result;
  }
  return run("admin", z.null(), null, (_, user) =>
    mutate((db) => {
      const sampleTeam = new Set(db.employees.filter((e) => e.sample).map((e) => e.id));
      db.orders = db.orders.filter((x) => !x.sample);
      db.quotes = db.quotes.filter((x) => !x.sample);
      db.expenses = db.expenses.filter((x) => !x.sample);
      db.leads = db.leads.filter((x) => !x.sample);
      db.tasks = db.tasks.filter((x) => !x.sample && !sampleTeam.has(x.assignee));
      db.notes = db.notes.filter((x) => !x.sample && !sampleTeam.has(x.owner));
      db.leaves = db.leaves.filter((x) => !x.sample);
      db.employees = db.employees.filter((x) => !x.sample);
      db.contacts = db.contacts.filter((x) => !x.sample);
      db.mails = db.mails.filter((x) => !x.sample);
      db.reviews = db.reviews.filter((x) => !x.sample);
      // Real orders that were handed to a sample team member go back to the owner.
      for (const o of db.orders) if (o.assignee && sampleTeam.has(o.assignee)) o.assignee = "admin";
      db.sampleVisits = {};
      log(db, user.name, "cleared all sample data");
      return null;
    }),
  );
}

/** Full JSON backup (password hashes left out). */
export async function exportBackup() {
  if (hasBackend()) {
    const result = await teamRequest<object>("/settings/backup");
    return result.ok ? { ok: true as const, data: JSON.stringify(result.data, null, 2) } : result;
  }
  return run("admin", z.null(), null, async () => {
    const db = structuredClone(await readDb());
    delete db.profile.passwordHash;
    delete db.ownerProfile?.passwordHash;
    db.employees.forEach((e) => ((e as { passwordHash?: string }).passwordHash = undefined));
    return JSON.stringify(db, null, 2);
  });
}

/** Clears the team chat history. */
export async function clearChat() {
  if (hasBackend()) return teamMutation<null>("/chat", undefined, "DELETE");
  return run("admin", z.null(), null, (_, user) =>
    mutate((db) => {
      db.messages = [];
      log(db, user.name, "cleared the team chat");
      return null;
    }),
  );
}

const fee = z.coerce.number().int("Use whole taka.").min(0, "A fee can't be negative.").max(maxDeliveryFee, `Keep each fee at or under ${maxDeliveryFee}.`);
const deliveryFeesSchema = z.object({ "inside-dhaka": fee, "outside-dhaka": fee, pickup: fee }).strict() satisfies z.ZodType<DeliveryFees, unknown>;

/**
 * Owner only: the delivery fees charged at checkout and on manual orders, shown on /info and in the top ticker.
 * Orders already placed keep the fee they were placed with.
 */
export async function saveDeliveryFees(input: unknown) {
  if (hasBackend()) {
    const fees = deliveryFeesSchema.safeParse(input);
    if (!fees.success) return { ok: false as const, error: fees.error.issues[0]?.message ?? "Check the fees." };
    const result = await teamMutation<unknown>("/settings/delivery", { fees: fees.data }, "PUT");
    if (result.ok) updateTag(deliveryTag);
    return result.ok ? { ok: true as const, data: null } : result;
  }
  return run("admin", deliveryFeesSchema, input, async (fees, user) => {
    await mutate((db) => {
      db.deliveryFees = fees;
      log(db, user.name, `set delivery fees: ${deliveryIds.map((id) => `${id} ${bdt(fees[id])}`).join(", ")}`);
    });
    updateTag(deliveryTag);
    return null;
  });
}
