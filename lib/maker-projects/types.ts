import type { CodeSnippet } from "@/lib/product-details";

/**
 * MakerBangla maker projects: the owner's own builds, shown in the Learning Hub at /learn/projects.
 * The imported set lives in `lib/data/maker-projects.json`; projects created or edited in Dashboard → Learning Hub
 * are stored in the dashboard store and take precedence over the imported copy with the same slug.
 */
export type ProjectStep = {
  title: string;
  /** Plain text in the project format (see `projectBlocks`). */
  body: string;
  /** Public image paths (`/images/projects/…`) or dashboard uploads (`/media/…`). */
  images: string[];
  code?: CodeSnippet[];
  /** YouTube video id. */
  video?: string;
};

export type MakerProject = {
  slug: string;
  title: string;
  summary: string;
  category: string;
  cover: string;
  gallery: string[];
  intro: string;
  supplies: string;
  /** Catalog product slugs that match the supply list. */
  parts: string[];
  steps: ProjectStep[];
  level?: "Beginner" | "Intermediate" | "Advanced";
  hours?: number;
  safety?: string;
  /** YouTube video id of the main build video. */
  video?: string;
  /** yyyy-mm-dd */
  publishedAt?: string;
  featured: boolean;
  published: boolean;
};

/** Card data for lists (no step content). */
export type ProjectCard = Pick<MakerProject, "slug" | "title" | "summary" | "category" | "cover" | "level" | "featured" | "publishedAt"> & { steps: number };

export const projectLevels = ["Beginner", "Intermediate", "Advanced"] as const;
export const projectsPath = "/learn/projects";
export const projectPath = (slug: string) => `${projectsPath}/${slug}`;
/** Slugs used by other pages under /learn/projects. */
export const reservedProjectSlugs = new Set(["shared", "create", "new"]);

export const projectLimits = { title: 140, summary: 320, category: 40, intro: 8000, supplies: 6000, safety: 600, steps: 40, stepTitle: 140, stepBody: 40000, stepImages: 8, gallery: 8, code: 4, codeSource: 40000 } as const;

export const youtubeId = /^[A-Za-z0-9_-]{11}$/;

/** Accepts a YouTube id or any common YouTube URL and returns the 11-character id. */
export function parseYoutube(value: string) {
  const text = value.trim();
  if (!text) return "";
  if (youtubeId.test(text)) return text;
  const match = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/.exec(text);
  return match?.[1] ?? null;
}

export function toCard(project: MakerProject): ProjectCard {
  const { slug, title, summary, category, cover, level, featured, publishedAt, steps } = project;
  return { slug, title, summary, category, cover, level, featured, publishedAt, steps: steps.length };
}

/**
 * Project text format (plain text, never HTML): blank lines separate blocks; "## " starts a heading; lines starting
 * with "- " form a bulleted list and "1. " a numbered list; ``` fences hold code; anything else is a paragraph.
 */
export type ProjectBlock =
  | { kind: "p" | "h"; text: string }
  | { kind: "ul" | "ol"; items: string[] }
  | { kind: "code"; text: string };

export function projectBlocks(text: string | undefined): ProjectBlock[] {
  const blocks: ProjectBlock[] = [];
  const parts = (text ?? "").replace(/\r\n?/g, "\n").split(/^```[^\n]*$/m);
  parts.forEach((part, index) => {
    if (index % 2 === 1) {
      const code = part.replace(/^\n|\n$/g, "");
      if (code.trim()) blocks.push({ kind: "code", text: code });
      return;
    }
    for (const chunk of part.split(/\n\s*\n/)) {
      const lines = chunk.split("\n").map((line) => line.trim()).filter(Boolean);
      let paragraph: string[] = [];
      const flush = () => {
        if (paragraph.length) blocks.push({ kind: "p", text: paragraph.join(" ") });
        paragraph = [];
      };
      for (const line of lines) {
        const heading = /^#{2,4}\s+(.+)$/.exec(line);
        const bullet = /^[-*•]\s+(.+)$/.exec(line);
        const numbered = /^\d{1,3}[.)]\s+(.+)$/.exec(line);
        const list = bullet ? "ul" : numbered ? "ol" : null;
        if (heading) {
          flush();
          blocks.push({ kind: "h", text: heading[1] });
        } else if (list) {
          flush();
          const last = blocks.at(-1);
          const item = (bullet ?? numbered)![1];
          if (last?.kind === list) last.items.push(item);
          else blocks.push({ kind: list, items: [item] });
        } else paragraph.push(line);
      }
      flush();
    }
  });
  return blocks;
}
