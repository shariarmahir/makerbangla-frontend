"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { challengeEntryOptions, teamChallenges, teamChallengePath } from "@/lib/challenges/catalog";
import { getProduct } from "@/lib/catalog";
import { slugify } from "@/lib/utils";
import { run, str, UserError } from "../action";
import { log, mutate } from "../db";

const slug = z.string().regex(/^[a-z0-9-]{1,90}$/);
const schema = z.object({
  slug: slug.optional(),
  title: str(100, 3, "Title"),
  track: str(75, 2, "Track"),
  summary: str(280, 10, "Summary"),
  product: slug.refine((value) => Boolean(getProduct(value)), "Choose a catalog product."),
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
  published: z.boolean(),
});

export async function saveChallenge(input: unknown) {
  return run("learning", schema, input, async (data, user) => {
    const saved = await mutate((db) => {
      const existing = db.challenges.findIndex((item) => item.slug === data.slug);
      if (data.slug && existing === -1) throw new UserError("This challenge no longer exists.");
      const base = slugify(data.title).slice(0, 65).replace(/-$/, "") || "team-challenge";
      let id = data.slug ?? base;
      while (!data.slug && [...teamChallenges, ...db.challenges].some((item) => item.slug === id)) {
        id = `${base}-${crypto.randomUUID().slice(0, 8)}`;
      }
      const item = { ...data, slug: id, equipment: [data.product] };
      if (existing === -1) db.challenges.unshift(item);
      else db.challenges[existing] = item;
      log(db, user.name, `${item.published ? "published" : "saved a draft of"} ${item.title}`);
      return item;
    });
    revalidatePath("/learn/challenges");
    revalidatePath(teamChallengePath(saved.slug));
    return saved;
  });
}
