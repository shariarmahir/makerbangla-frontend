import "server-only";
import { connection } from "next/server";
import { readDb } from "@/lib/admin/db";
import { teamChallenges, type TeamChallenge } from "./catalog";

export async function listPublishedChallenges(): Promise<readonly TeamChallenge[]> {
  await connection();
  const db = await readDb();
  return [...db.challenges.filter(({ published }) => published), ...teamChallenges];
}

export async function findPublishedChallenge(slug: string) {
  return teamChallenges.find((item) => item.slug === slug) ?? (await listPublishedChallenges()).find((item) => item.slug === slug);
}
