export const projectStorageKey = "makerbangla.learning-projects.v1";
export const projectsChanged = "makerbangla:learning-projects";
export const projectLimit = 40;
export const studioPath = "/learn/engineering-lab/create";
export const recipesPath = "/learn/recipes/create";

export type ProjectContent = { title: string; parts: string; steps: string; goal?: string };
export type Project = ProjectContent & { id: string };

export function parseProjectContent(value: unknown): ProjectContent | null {
  if (!value || typeof value !== "object") return null;
  const { title, parts, steps, goal } = value as Record<string, unknown>;
  if (typeof title !== "string" || !title.trim() || title.length > 100 ||
    typeof parts !== "string" || parts.length > 1000 || typeof steps !== "string" || steps.length > 4000 ||
    (goal !== undefined && (typeof goal !== "string" || goal.length > 300))) return null;
  return { title, parts, steps, goal };
}

const idFormat = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;

export function readProjects(raw: string): Project[] {
  if (raw.length > 300_000) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.slice(0, projectLimit).flatMap((record) => {
      const project = parseProjectContent(record);
      return project && typeof record.id === "string" && idFormat.test(record.id) ? [{ ...project, id: record.id }] : [];
    });
  } catch { return []; }
}
