export { cn } from "cn";

const fmt = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

/** Bangladeshi Taka with South-Asian digit grouping, e.g. BDT 1,25,000 */
export const bdt = (n: number) => `BDT ${fmt.format(n)}`;

export const discount = (price: number, old?: number) => (old && old > price ? Math.round((1 - price / old) * 100) : 0);

/**
 * Calendar date in Bangladesh time (UTC+6, no daylight saving) as YYYY-MM-DD, from an ISO string, epoch ms or Date.
 * Use it for every date a person reads (order numbers, CSV columns, file names) so they match the dashboard metrics:
 * a plain `toISOString().slice(0, 10)` is UTC and gives the previous day for anything between 00:00 and 06:00 in Dhaka.
 */
export const dhakaDate = (at: string | number | Date = Date.now()) =>
  new Date(new Date(at).getTime() + 6 * 3_600_000).toISOString().slice(0, 10);

/** URL-safe slug, e.g. "Texas Instruments" → "texas-instruments" */
export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
