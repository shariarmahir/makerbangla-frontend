import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Db } from "@/lib/admin/types";
import { teamChallenges, type ManagedChallenge, type TeamChallenge } from "./catalog";
import { publicLearning } from "@/lib/learning-store";

const builtInSlugs = new Set(teamChallenges.map(({ slug }) => slug));
export const isBuiltInChallenge = (slug: string) => builtInSlugs.has(slug);

/**
 * Every challenge the dashboard manages: ones created there first, then the built-in briefs (an edited built-in keeps
 * its place; deleted ones drop out).
 */
export function mergeChallenges(db: Pick<Db, "challenges" | "removedChallenges">): ManagedChallenge[] {
  const edited = new Map(db.challenges.map((item) => [item.slug, item]));
  const removed = new Set(db.removedChallenges ?? []);
  return [
    ...db.challenges.filter(({ slug }) => !builtInSlugs.has(slug)),
    ...teamChallenges.filter(({ slug }) => !removed.has(slug)).map((item) => edited.get(item.slug) ?? { ...item, published: true }),
  ];
}

export const challengesTag = "team-challenges";

/** Cached until a dashboard change calls `updateTag(challengesTag)`, so static pages (the hub overview) can list them. */
export async function listPublishedChallenges(): Promise<readonly TeamChallenge[]> {
  "use cache";
  cacheTag(challengesTag);
  cacheLife("hours");
  return mergeChallenges(await publicLearning()).filter(({ published }) => published);
}

export async function findPublishedChallenge(slug: string) {
  return (await listPublishedChallenges()).find((item) => item.slug === slug);
}
