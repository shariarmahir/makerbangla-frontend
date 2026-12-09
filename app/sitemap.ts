import type { MetadataRoute } from "next";
import { articles } from "@/lib/data/articles";
import { categories, products as sampleProducts } from "@/lib/data/catalog";
import { labGuides, recipes } from "@/lib/data/learning";
import { competitionPath, competitions, teamChallengePath } from "@/lib/challenges/catalog";
import { listPublishedChallenges } from "@/lib/challenges/published";
import { listProjectCards } from "@/lib/maker-projects/data";
import { storeProducts } from "@/lib/backend";
import { brands } from "@/lib/catalog";
import { site } from "@/lib/site";

/** Lists only what is live: published projects and challenges (dashboard edits included) and the live catalog. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const url = (path: string) => `${site.url}${path}`;
  const [projects, teamChallenges, products] = await Promise.all([
    listProjectCards(),
    listPublishedChallenges(),
    storeProducts().catch(() => sampleProducts),
  ]);
  return [
    { url: url("/"), changeFrequency: "daily", priority: 1 },
    { url: url("/shop"), changeFrequency: "daily", priority: 0.9 },
    { url: url("/brands"), changeFrequency: "weekly", priority: 0.7 },
    ...["/learn", "/learn/engineering-lab", "/learn/recipes", "/learn/projects", "/learn/lab-guides", "/learn/challenges", "/learn/competitions"].map((path) => ({
      url: url(path), changeFrequency: "weekly" as const, priority: 0.8,
    })),
    ...recipes.map(({ slug }) => ({ url: url(`/learn/${slug}`), changeFrequency: "monthly" as const })),
    ...projects.map(({ slug }) => ({ url: url(`/learn/projects/${slug}`), changeFrequency: "monthly" as const })),
    ...labGuides.map(({ department }) => ({ url: url(`/learn/lab-guides/${department.toLowerCase()}`), changeFrequency: "monthly" as const })),
    ...teamChallenges.map(({ slug }) => ({ url: url(teamChallengePath(slug)), changeFrequency: "weekly" as const })),
    ...competitions.map(({ slug }) => ({ url: url(competitionPath(slug)), changeFrequency: "weekly" as const })),
    { url: url("/blog"), changeFrequency: "weekly", priority: 0.7 },
    { url: url("/contact"), changeFrequency: "yearly", priority: 0.5 },
    { url: url("/track"), changeFrequency: "yearly", priority: 0.4 },
    ...categories.map((c) => ({ url: url(`/shop?category=${c.slug}`), changeFrequency: "weekly" as const, priority: 0.7 })),
    ...brands.map((b) => ({ url: url(`/shop?brand=${b.slug}`), changeFrequency: "weekly" as const, priority: 0.6 })),
    ...products.map((p) => ({ url: url(`/products/${p.slug}`), changeFrequency: "weekly" as const, priority: 0.8, images: [url(`/images/products/${p.slug}.webp`)] })),
    ...articles.map((a) => ({ url: url(`/blog/${a.slug}`), lastModified: a.date, changeFrequency: "monthly" as const, priority: 0.6 })),
    { url: url("/policies"), changeFrequency: "yearly", priority: 0.3 },
  ];
}
