"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { hasBackend, productLookup } from "@/lib/backend";
import { adminLearning } from "@/lib/learning-store";
import { isSeedProject, mergeProjects, projectsTag } from "@/lib/maker-projects/data";
import { parseYoutube, projectLevels, projectLimits as L, reservedProjectSlugs, type MakerProject } from "@/lib/maker-projects/types";
import { codeLanguages, type CodeLanguage } from "@/lib/product-details";
import { slugify } from "@/lib/utils";
import { mediaOrPath, run, str, teamMutation, UserError, type Result } from "../action";
import { log, mutate } from "../db";

const slug = z.string().regex(/^[a-z0-9-]{1,90}$/);
const youtube = z.string().max(200).transform((value, ctx) => {
  const id = parseYoutube(value);
  if (id === null) ctx.addIssue({ code: "custom", message: "Use a YouTube link or video id." });
  return id || undefined;
});
const code = z.object({
  title: str(80, 1, "Code title"),
  language: z.enum(Object.keys(codeLanguages) as [CodeLanguage, ...CodeLanguage[]]),
  source: z.string().max(L.codeSource, "Code is too long.").refine((s) => s.trim().length > 0, "Paste the code or remove the block."),
});
const step = z.object({
  title: str(L.stepTitle, 1, "Step title"),
  body: z.string().trim().max(L.stepBody, "A step is too long."),
  images: z.array(mediaOrPath).max(L.stepImages, `Up to ${L.stepImages} pictures per step.`),
  code: z.array(code).max(L.code).optional(),
  video: youtube.optional(),
});
const schema = z.object({
  slug: slug.optional(),
  title: str(L.title, 3, "Title"),
  summary: str(L.summary, 10, "Summary"),
  category: str(L.category, 2, "Category"),
  cover: mediaOrPath,
  gallery: z.array(mediaOrPath).max(L.gallery),
  intro: z.string().trim().max(L.intro, "Introduction is too long."),
  supplies: z.string().trim().max(L.supplies, "Supplies list is too long."),
  parts: z.array(slug).max(20),
  steps: z.array(step).max(L.steps, `Up to ${L.steps} steps.`),
  level: z.enum(projectLevels).optional(),
  hours: z.number().positive().max(500).optional(),
  safety: z.string().trim().max(L.safety).optional(),
  video: youtube.optional(),
  publishedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  featured: z.boolean(),
  published: z.boolean(),
});

/** Drops undefined fields only: empty strings stay, because intro, supplies and step bodies are required strings. */
const clean = <T extends Record<string, unknown>>(item: T) =>
  Object.fromEntries(Object.entries(item).filter(([, value]) => value !== undefined)) as T;

/** With the backend: send a project change there (it checks the session, the Learning Hub area and every field). */
async function forward<T>(path: string, body: unknown, method: string): Promise<Result<T>> {
  const result = await teamMutation<T>(`/learning/projects${path}`, body, method);
  if (result.ok) updateTag(projectsTag);
  return result;
}
const slugOf = (input: unknown) => z.object({ slug }).safeParse(input);
const invalid = { ok: false as const, error: "This project no longer exists." };

/** Full project for the editor (the list only carries card data). */
export async function getProject(input: unknown) {
  return run("learning", z.object({ slug }), input, async ({ slug: id }) => {
    const project = mergeProjects(await adminLearning()).find((item) => item.slug === id);
    if (!project) throw new UserError("This project no longer exists.");
    return project;
  });
}

export async function saveProject(input: unknown) {
  if (hasBackend()) {
    const target = input && typeof input === "object" && "slug" in input && input.slug !== undefined ? slugOf(input) : null;
    if (target && !target.success) return invalid;
    return target ? forward<{ slug: string }>(`/${target.data.slug}`, input, "PUT") : forward<{ slug: string }>("", input, "POST");
  }
  return run("learning", schema, input, async (data, user) => {
    // Checked here, not in the schema: the live catalog (backend) is async.
    const find = await productLookup();
    if (data.parts.some((item) => !find(item))) throw new UserError("Choose catalog products only.");
    const saved = await mutate((db) => {
      const all = mergeProjects(db);
      if (data.slug && !all.some((item) => item.slug === data.slug)) throw new UserError("This project no longer exists.");
      const full = slugify(data.title);
      const base = (full.length > 64 ? full.slice(0, 64).replace(/-[^-]*$/, "") : full) || "maker-project";
      let id = data.slug ?? base;
      while (!data.slug && (reservedProjectSlugs.has(id) || all.some((item) => item.slug === id) || db.removedProjects.includes(id))) {
        id = `${base}-${crypto.randomUUID().slice(0, 6)}`;
      }
      const steps = data.steps.map((item) => clean({ ...item, code: item.code?.length ? item.code : undefined }));
      const item = clean({ ...data, slug: id, steps, safety: data.safety || undefined }) as MakerProject;
      const index = db.projects.findIndex((project) => project.slug === id);
      if (index === -1) db.projects.unshift(item);
      else db.projects[index] = item;
      log(db, user.name, `${item.published ? "published" : "saved a draft of"} the project ${item.title}`);
      return item;
    });
    updateTag(projectsTag);
    return { slug: saved.slug };
  });
}

/** Publish / hide and feature / unfeature without opening the editor. */
export async function setProjectFlags(input: unknown) {
  if (hasBackend()) {
    const flags = z.object({ slug, published: z.boolean().optional(), featured: z.boolean().optional() }).safeParse(input);
    if (!flags.success) return invalid;
    // The backend stores whole projects: read the current one (an imported project comes from the website's copy).
    const current = await getProject({ slug: flags.data.slug });
    if (!current.ok) return current;
    const { slug: id, published, featured } = flags.data;
    const result = await forward<{ slug: string }>(`/${id}`, { ...current.data, ...(published === undefined ? {} : { published }), ...(featured === undefined ? {} : { featured }) }, "PUT");
    return result.ok ? { ok: true as const, data: null } : result;
  }
  return run("learning", z.object({ slug, published: z.boolean().optional(), featured: z.boolean().optional() }), input, async ({ slug: id, published, featured }, user) => {
    await mutate((db) => {
      const project = mergeProjects(db).find((item) => item.slug === id);
      if (!project) throw new UserError("This project no longer exists.");
      const next = { ...project, ...(published === undefined ? {} : { published }), ...(featured === undefined ? {} : { featured }) };
      const index = db.projects.findIndex((item) => item.slug === id);
      if (index === -1) db.projects.unshift(next);
      else db.projects[index] = next;
      log(db, user.name, `${published === undefined ? (featured ? "featured" : "unfeatured") : published ? "published" : "hid"} the project ${project.title}`);
    });
    updateTag(projectsTag);
    return null;
  });
}

export async function deleteProject(input: unknown) {
  if (hasBackend()) {
    const target = slugOf(input);
    return target.success ? forward<null>(`/${target.data.slug}`, undefined, "DELETE") : invalid;
  }
  return run("learning", z.object({ slug }), input, async ({ slug: id }, user) => {
    await mutate((db) => {
      const project = mergeProjects(db).find((item) => item.slug === id);
      if (!project) throw new UserError("This project no longer exists.");
      db.projects = db.projects.filter((item) => item.slug !== id);
      if (isSeedProject(id) && !db.removedProjects.includes(id)) db.removedProjects.push(id);
      log(db, user.name, `deleted the project ${project.title}`);
    });
    updateTag(projectsTag);
    return null;
  });
}

/** Brings back every imported project that was deleted. Edited copies stay as they are. */
export async function restoreImportedProjects() {
  if (hasBackend()) return forward<number>("/restore", undefined, "POST");
  return run("learning", z.object({}), {}, async (_, user) => {
    const count = await mutate((db) => {
      const restored = db.removedProjects.length;
      db.removedProjects = [];
      if (restored) log(db, user.name, `restored ${restored} deleted projects`);
      return restored;
    });
    updateTag(projectsTag);
    return count;
  });
}
