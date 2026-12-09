import "server-only";
import { readDb } from "@/lib/admin/db";
import { teamData } from "@/lib/admin/action";
import type { Db } from "@/lib/admin/types";
import { backendRequest, hasBackend } from "@/lib/backend";

/**
 * Learning Hub entries edited in the dashboard (maker projects, team challenges), in the `Db` shape that
 * `mergeProjects` / `mergeChallenges` take: from the backend when API_URL is set, else the built-in JSON store.
 * The imported projects and built-in challenges themselves ship with the website and are merged in by those helpers.
 */
export type LearningState = Pick<Db, "projects" | "removedProjects" | "challenges" | "removedChallenges">;
export type LearningIndex = { projects: string[]; removedProjects: string[]; challenges: string[]; removedChallenges: string[] };

const pick = (db: Db): LearningState => ({ projects: db.projects, removedProjects: db.removedProjects, challenges: db.challenges, removedChallenges: db.removedChallenges });

/** Published entries only (unpublished edits of shipped content arrive as removed). Throws if the backend fails. */
export async function publicLearning(): Promise<LearningState> {
  if (!hasBackend()) return pick(await readDb());
  const result = await backendRequest<LearningState>("/learning");
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

/** Everything, drafts included — dashboard only (the backend checks the session and the Learning Hub area). */
export async function adminLearning(): Promise<LearningState> {
  return hasBackend() ? teamData<LearningState>("/learning") : pick(await readDb());
}

/** Slugs only, for the proxy's 404 check: published entries, and shipped slugs that are deleted or hidden. */
export async function learningIndex(): Promise<LearningIndex> {
  if (hasBackend()) {
    const result = await backendRequest<LearningIndex>("/learning/index");
    if (!result.ok) throw new Error(result.error);
    return result.data;
  }
  const db = await readDb();
  const hidden = <T extends { slug: string; published: boolean }>(items: T[]) => items.filter((item) => !item.published).map((item) => item.slug);
  return {
    projects: db.projects.filter((item) => item.published).map((item) => item.slug),
    removedProjects: [...db.removedProjects, ...hidden(db.projects)],
    challenges: db.challenges.filter((item) => item.published).map((item) => item.slug),
    removedChallenges: [...db.removedChallenges, ...hidden(db.challenges)],
  };
}
