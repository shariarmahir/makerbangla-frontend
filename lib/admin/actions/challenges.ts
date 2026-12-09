"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { challengeEntryOptions, teamChallengePath } from "@/lib/challenges/catalog";
import { challengesTag, isBuiltInChallenge, mergeChallenges } from "@/lib/challenges/published";
import { hasBackend, productLookup } from "@/lib/backend";
import { slugify } from "@/lib/utils";
import { run, str, teamMutation, UserError } from "../action";
import type { ManagedChallenge } from "@/lib/challenges/catalog";
import { log, mutate } from "../db";

const slug = z.string().regex(/^[a-z0-9-]{1,90}$/);
const product = slug;
const schema = z.object({
  slug: slug.optional(),
  title: str(100, 3, "Title"),
  track: str(75, 2, "Track"),
  summary: str(280, 10, "Summary"),
  product,
  tone: z.enum(["navy", "sky", "yellow"]),
  level: z.enum(["Beginner", "Intermediate"]),
  audience: str(100, 2, "Audience"),
  teamSize: str(50, 1, "Team size"),
  duration: str(50, 1, "Duration"),
  entry: z.enum(challengeEntryOptions),
  rewards: str(250),
  brief: str(2500, 20, "Brief"),
  deliverables: z.array(str(220, 2, "Deliverable")).min(1).max(10),
  criteria: z.array(z.object({ label: str(120, 2, "Criterion"), weight: z.number().int().min(1).max(100) })).min(1).max(10)
    .refine((items) => items.reduce((sum, item) => sum + item.weight, 0) === 100, "Scoring weights must total 100%."),
  equipment: z.array(product).max(10).optional(),
  published: z.boolean(),
});

function refresh(id: string) {
  updateTag(challengesTag);
  revalidatePath("/learn/challenges");
  revalidatePath(teamChallengePath(id));
  revalidatePath("/learn");
}

export async function saveChallenge(input: unknown) {
  if (hasBackend()) {
    const raw = input && typeof input === "object" && "slug" in input ? input.slug : undefined;
    const target = raw === undefined ? null : slug.safeParse(raw);
    if (target && !target.success) return { ok: false as const, error: "This challenge no longer exists." };
    const result = await teamMutation<ManagedChallenge>(target ? `/learning/challenges/${target.data}` : "/learning/challenges", input, target ? "PUT" : "POST");
    if (result.ok) refresh(result.data.slug);
    return result;
  }
  return run("learning", schema, input, async (data, user) => {
    // Checked here, not in the schema: the live catalog (backend) is async.
    const find = await productLookup();
    if ([data.product, ...(data.equipment ?? [])].some((item) => !find(item))) throw new UserError("Choose catalog products only.");
    const saved = await mutate((db) => {
      const all = mergeChallenges(db);
      if (data.slug && !all.some((item) => item.slug === data.slug)) throw new UserError("This challenge no longer exists.");
      const base = slugify(data.title).slice(0, 65).replace(/-$/, "") || "team-challenge";
      let id = data.slug ?? base;
      while (!data.slug && (all.some((item) => item.slug === id) || isBuiltInChallenge(id))) {
        id = `${base}-${crypto.randomUUID().slice(0, 8)}`;
      }
      const equipment = [...new Set([data.product, ...(data.equipment ?? [])])];
      const item = { ...data, slug: id, equipment };
      const existing = db.challenges.findIndex((challenge) => challenge.slug === id);
      if (existing === -1) db.challenges.unshift(item);
      else db.challenges[existing] = item;
      log(db, user.name, `${item.published ? "published" : "saved a draft of"} ${item.title}`);
      return item;
    });
    refresh(saved.slug);
    return saved;
  });
}

export async function deleteChallenge(input: unknown) {
  if (hasBackend()) {
    const target = z.object({ slug }).safeParse(input);
    if (!target.success) return { ok: false as const, error: "This challenge no longer exists." };
    const result = await teamMutation<null>(`/learning/challenges/${target.data.slug}`, undefined, "DELETE");
    if (result.ok) refresh(target.data.slug);
    return result;
  }
  return run("learning", z.object({ slug }), input, async ({ slug: id }, user) => {
    await mutate((db) => {
      const challenge = mergeChallenges(db).find((item) => item.slug === id);
      if (!challenge) throw new UserError("This challenge no longer exists.");
      db.challenges = db.challenges.filter((item) => item.slug !== id);
      if (isBuiltInChallenge(id) && !db.removedChallenges.includes(id)) db.removedChallenges.push(id);
      log(db, user.name, `deleted the challenge ${challenge.title}`);
    });
    refresh(id);
    return null;
  });
}
