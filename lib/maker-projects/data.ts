import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import seedData from "@/lib/data/maker-projects.json";
import { publicLearning } from "@/lib/learning-store";
import type { Db } from "@/lib/admin/types";
import { toCard, type MakerProject } from "./types";

export const projectsTag = "maker-projects";

/** The imported projects, most viewed first. */
export const seedProjects = seedData as MakerProject[];
const seedSlugs = new Set(seedProjects.map(({ slug }) => slug));
export const isSeedProject = (slug: string) => seedSlugs.has(slug);

/**
 * Projects created in the dashboard come first, then the imported set in its original order; an edited imported
 * project keeps its place and removed ones drop out.
 */
export function mergeProjects(db: Pick<Db, "projects" | "removedProjects">): MakerProject[] {
  const edited = new Map(db.projects.map((project) => [project.slug, project]));
  const removed = new Set(db.removedProjects);
  const created = db.projects.filter(({ slug }) => !seedSlugs.has(slug));
  const imported = seedProjects.filter(({ slug }) => !removed.has(slug)).map((project) => edited.get(project.slug) ?? project);
  return [...created, ...imported];
}

async function publishedProjects() {
  "use cache";
  cacheTag(projectsTag);
  cacheLife("hours");
  return mergeProjects(await publicLearning()).filter(({ published }) => published);
}

export async function listProjectCards() {
  return (await publishedProjects()).map(toCard);
}

export async function findPublishedProject(slug: string) {
  return (await publishedProjects()).find((project) => project.slug === slug);
}
