import { z } from "zod";
import { engineeringPaths, type EngineeringPath } from "./profile";

export const portfolioKinds = ["recipe", "circuit", "challenge", "competition"] as const;
export const participationStatuses = ["interested", "attending", "completed"] as const;
export const kindLabels = { recipe: "Circuit recipe", circuit: "CircuitForge design", challenge: "Team challenge", competition: "Competition" };
export const statusLabels = { interested: "Interested", attending: "Attending", completed: "Completed" };
export const activityLabels = { added: "Added", ...statusLabels };
export const handlePattern = /^[a-f0-9]{24}$/;

const kind = z.enum(portfolioKinds);
const status = z.enum(participationStatuses);
const path = z.enum(Object.keys(engineeringPaths) as EngineeringPath[]);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const entry = z.object({ id: z.uuid(), kind, source: z.string(), title: z.string(), summary: z.string(),
  snapshot: z.string().regex(/^[\w-]{1,45000}$/).nullable(), status: status.nullable(), createdAt: z.iso.datetime() });
const activity = z.object({ entryId: z.uuid(), action: z.enum(["added", ...participationStatuses]), title: z.string(), kind, occurredAt: z.iso.datetime(), day });

export const portfolioSchema = z.object({ handle: z.string().regex(handlePattern).nullable(), headline: z.string(), bio: z.string(),
  skills: z.array(z.string()), published: z.boolean(),
  photo: z.string().regex(/^\/media\/[a-f0-9]{32}\.webp$/).nullable().catch(null).default(null), entries: z.array(entry), activity: z.array(activity), today: day });
export const publicPortfolioSchema = portfolioSchema.extend({ name: z.string(), path, discipline: z.string().nullable() });

export type Portfolio = z.infer<typeof portfolioSchema>;
export type PortfolioEntry = z.infer<typeof entry>;
export type PortfolioActivity = z.infer<typeof activity>;
export type PublicPortfolio = z.infer<typeof publicPortfolioSchema>;
export type PortfolioEvent = { id: string; title: string; kind: "challenge" | "competition" };
export type PortfolioResult = { error?: string; message?: string } | null;
