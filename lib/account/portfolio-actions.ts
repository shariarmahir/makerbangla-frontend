"use server";

import { z } from "zod";
import { competitions } from "@/lib/challenges/catalog";
import { findPublishedChallenge } from "@/lib/challenges/published";
import { decodeSharedProject } from "@/lib/learning-hub/project-sharing";
import { currentToken } from "./service";
import { participationStatuses, type PortfolioResult } from "./portfolio";
import { updatePortfolio } from "./portfolio-service";

const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
};

const updateStatus = z.enum(participationStatuses);
const uuid = z.uuid();
const project = z.object({ id: uuid, kind: z.enum(["recipe", "circuit"]), snapshot: z.string().max(45_000) });
const event = /^(challenge|competition):([a-z0-9-]{1,90})$/;

export async function savePortfolioProfile(_: PortfolioResult, form: FormData): Promise<PortfolioResult> {
  const skills = text(form, "skills").split(",").map((skill) => skill.trim()).filter(Boolean);
  if (skills.length > 12 || skills.some((skill) => skill.length > 32)) return { error: "Use up to 12 skills, with at most 32 characters each." };
  return updatePortfolio("portfolio", "PATCH", "Profile updated.", {
    name: text(form, "name"), path: text(form, "path"), discipline: text(form, "discipline"),
    headline: text(form, "headline"), bio: text(form, "bio"), skills, published: form.get("published") === "on",
  });
}

export async function addPortfolioProject(input: unknown): Promise<PortfolioResult> {
  if (!await currentToken()) return { error: "Sign in to update your portfolio." };
  const parsed = project.safeParse(input);
  if (!parsed.success) return { error: "This saved project could not be read." };
  const { id, kind, snapshot } = parsed.data;
  const decoded = await decodeSharedProject(snapshot);
  if (!decoded || decoded.kind !== kind || (kind === "circuit" && !decoded.circuit?.parts.length)) return { error: "Save a valid project before adding it to your portfolio." };
  const { title, goal, steps } = decoded.project;
  return updatePortfolio("portfolio/entries", "POST", "Project saved to your portfolio.", {
    kind, source: id, title, summary: (goal || steps || "").slice(0, 300), snapshot,
  });
}

export async function addPortfolioEvent(_: PortfolioResult, form: FormData): Promise<PortfolioResult> {
  if (!await currentToken()) return { error: "Sign in to update your portfolio." };
  const match = event.exec(text(form, "event"));
  const status = updateStatus.safeParse(text(form, "status"));
  if (!match || !status.success) return { error: "Choose an event and your participation status." };
  const [, kind, slug] = match;
  const item = kind === "competition" ? competitions.find((entry) => entry.slug === slug) : await findPublishedChallenge(slug);
  if (!item) return { error: "This event is no longer available." };
  return updatePortfolio("portfolio/entries", "POST", "Participation saved.", { kind, source: slug, title: item.title.slice(0, 150), summary: item.summary.slice(0, 300), status: status.data });
}

export async function changePortfolioStatus(id: string, _: PortfolioResult, form: FormData): Promise<PortfolioResult> {
  const status = updateStatus.safeParse(text(form, "status"));
  if (!uuid.safeParse(id).success || !status.success) return { error: "Choose a participation status." };
  return updatePortfolio(`portfolio/entries/${id}`, "PATCH", "Status updated.", { status: status.data });
}

const photoTypes = /^image\/(png|jpe?g|webp|avif)$/;

/** Portrait photo: checked here, then re-encoded by the backend (4:5 WebP, metadata stripped). */
export async function uploadPortfolioPhoto(_: PortfolioResult, form: FormData): Promise<PortfolioResult> {
  const file = form.get("photo");
  if (!(file instanceof File) || !file.size) return { error: "Choose a photo to upload." };
  if (!photoTypes.test(file.type)) return { error: "Use a PNG, JPG, WebP or AVIF photo." };
  if (file.size > 4 * 1024 * 1024) return { error: "Photos must be 4 MB or smaller." };
  const upload = new FormData();
  upload.set("file", file, "photo");
  return updatePortfolio("portfolio/photo", "POST", "Photo updated.", upload);
}

export async function removePortfolioPhoto(): Promise<PortfolioResult> {
  return updatePortfolio("portfolio/photo", "DELETE", "Photo removed.");
}

export async function removePortfolioEntry(id: string): Promise<PortfolioResult> {
  if (!uuid.safeParse(id).success) return { error: "Invalid portfolio entry." };
  return updatePortfolio(`portfolio/entries/${id}`, "DELETE", "Entry removed.");
}
