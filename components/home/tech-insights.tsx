import Image from "next/image";
import Link from "next/link";
import { cacheLife } from "next/cache";
import { ArrowRight, ArrowUpRight, CalendarDays, Clock } from "lucide-react";
import { MagicLink } from "@/components/ui/magic-button";
import { competitionPath, competitions, competitionStatus, type Competition } from "@/lib/challenges/catalog";
import { productVisual } from "@/lib/catalog";
import { missions } from "@/lib/circuit-forge/model";
import { articles, formatDate, type Article, type Topic } from "@/lib/data/articles";
import { labGuides, recipes } from "@/lib/data/learning";
import { tones, type ToneName } from "@/lib/tones";
import { cn } from "@/lib/utils";

export const topicTone: Record<Topic, string> = {
  Innovation: "bg-tile-blue text-white",
  "Future Tech": "bg-tile-navy text-tile-yellow",
  Learning: "bg-tile-yellow text-tile-navy",
  Research: "bg-tile-sky text-tile-navy",
};

/** Card surface per topic (used where no explicit tone is passed, e.g. /blog). */
const topicCard: Record<Topic, ToneName> = { Innovation: "blue", "Future Tech": "navy", Learning: "yellow", Research: "sky" };

export function TopicChip({ topic, className }: { topic: Topic; className?: string }) {
  return <span className={cn("inline-block rounded-full px-2.5 py-1 text-[10.5px] font-extrabold tracking-wide uppercase", topicTone[topic], className)}>{topic}</span>;
}

/** Whole-card link: the title's link stretches over the card, with the focus ring drawn on the card. */
const cover = "outline-none after:absolute after:inset-0 after:z-10 focus-visible:after:ring-4";

/** Used by /blog. */
export function ArticleCard({ a, tone, className, loading, sizes = "(min-width:1024px) 320px, (min-width:640px) 50vw, 80vw" }: { a: Article; tone?: ToneName; className?: string; loading?: "eager"; sizes?: string }) {
  const t = tones[tone ?? topicCard[a.topic]];
  return (
    <article className={cn("group relative flex flex-col rounded-[24px] p-2 transition-[translate,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_28px_50px_-30px_rgb(14_31_77/0.7)]", t.bg, className)}>
      <div className="relative aspect-16/10 overflow-hidden rounded-[18px] bg-black/10">
        <Image src={a.image} alt="" fill loading={loading} sizes={sizes} className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]" />
        <span aria-hidden className="absolute inset-0 bg-linear-to-t from-black/30 via-transparent to-black/10" />
        <TopicChip topic={a.topic} className="absolute top-3 left-3 shadow-[0_6px_16px_-6px_rgb(0_0_0/0.5)]" />
        <span aria-hidden className="absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-white text-tile-navy shadow-[0_8px_20px_-8px_rgb(0_0_0/0.6)] transition-[rotate,background-color] duration-300 group-hover:rotate-45 group-hover:bg-tile-yellow">
          <ArrowUpRight className="size-4" />
        </span>
      </div>
      <div className="flex flex-1 flex-col px-3 pt-4 pb-3">
        <h3 className={cn("line-clamp-2 text-[15px] leading-snug font-extrabold text-balance", t.text)}>
          <Link href={`/blog/${a.slug}`} className={cn(cover, "after:rounded-[24px] focus-visible:after:ring-brand/60")}>{a.title}</Link>
        </h3>
        <p className={cn("mt-auto flex items-center justify-between gap-3 pt-4 text-[11.5px] font-semibold", t.muted)}>
          <time dateTime={a.date}>{formatDate(a.date)}</time>
          <span className="flex items-center gap-1 tabular-nums"><Clock aria-hidden className="size-3.5" /> {a.minutes} min read</span>
        </p>
      </div>
    </article>
  );
}

/** Current time for "upcoming" competitions, refreshed hourly (server components may not read the clock outside a cache). */
async function hubNow() {
  "use cache";
  cacheLife("hours");
  return Date.now();
}

const dayMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Dhaka" });

/** The next date that matters for a competition still ahead: entries closing, else the final/schedule end. */
function nextDate(c: Competition, now: number) {
  const close = c.entryClosesAt ? Date.parse(c.entryClosesAt) : NaN;
  if (close > now) return { at: close, label: "Entries close" };
  const end = c.scheduleEnd ? Date.parse(c.scheduleEnd) : NaN;
  if (end > now) return { at: end, label: "Runs until" };
  return null;
}

type Tile = { key: string; href: string; label: string; visual: React.ReactNode };

export async function TechInsights() {
  const now = await hubNow();
  const [lead, ...rest] = articles;
  const labCount = labGuides.reduce((n, d) => n + d.labs.length, 0);

  const upcoming = competitions
    .filter((c) => competitionStatus(c, now) !== "Past edition")
    .map((c) => ({ c, d: nextDate(c, now) }))
    .filter((x): x is { c: Competition; d: { at: number; label: string } } => x.d !== null)
    .sort((a, b) => a.d.at - b.d.at)
    .slice(0, 3);

  const stats = [
    { value: recipes.length, label: "circuit recipes", href: "/learn/recipes" },
    { value: labCount, label: "lab guides", href: "/learn/lab-guides" },
    { value: missions.length, label: "CircuitForge missions", href: "/learn/engineering-lab" },
    { value: competitions.length, label: "competitions", href: "/learn/competitions" },
  ];

  const photo = (src: string) => <Image src={src} alt="" fill sizes="(min-width:1280px) 130px, 30vw" className="object-cover transition-transform duration-700 ease-out group-hover/tile:scale-[1.08]" />;

  const tiles: Tile[] = [
    ...recipes.slice(0, 4).map((r) => ({
      key: r.slug,
      href: `/learn/${r.slug}`,
      label: r.title,
      visual: (
        <span className={cn("absolute inset-0", tones[r.tone].bg)}>
          <Image src={productVisual(r.product).src} alt="" fill sizes="(min-width:1280px) 130px, 30vw" className="cutout-shadow object-contain p-3 transition-transform duration-700 ease-out group-hover/tile:scale-[1.1]" />
        </span>
      ),
    })),
    { key: "forge", href: "/learn/engineering-lab", label: "CircuitForge lab", visual: photo("/images/learning/circuit-forge.webp") },
    { key: "labs", href: "/learn/lab-guides", label: `Lab guides · ${labGuides.length} departments`, visual: photo("/images/banners/kit.webp") },
    ...upcoming.map(({ c, d }) => ({
      key: c.slug,
      href: competitionPath(c.slug),
      label: c.title,
      visual: (
        <span className="absolute inset-0 grid place-content-center bg-[radial-gradient(circle_at_30%_20%,var(--color-tile-blue),var(--color-tile-navy)_60%,var(--color-tile-midnight))] text-center text-white">
          <span className="text-[10px] font-bold tracking-wide text-white/70 uppercase">{d.label}</span>
          <time dateTime={new Date(d.at).toISOString()} className="mt-0.5 text-[clamp(1.05rem,1.5vw,1.35rem)] leading-none font-black text-tile-yellow tabular-nums">{dayMonth.format(d.at)}</time>
        </span>
      ),
    })),
    ...rest.slice(0, 6 - upcoming.length).map((a) => ({ key: a.slug, href: `/blog/${a.slug}`, label: a.title, visual: photo(a.image) })),
  ];

  return (
    <section data-ruler-label="Insights" aria-labelledby="insights-title" className="bg-soft py-12 sm:py-16">
      <div className="container-x">
        <div className="mb-7 flex items-center justify-between gap-4">
          <h2 id="insights-title" className="text-[clamp(1.15rem,2.4vw,1.75rem)] font-black tracking-tight whitespace-nowrap text-ink">
            Tech Insights <span className="text-brand">&amp;</span> Innovation
          </h2>
          <MagicLink href="/blog" variant="brand" size="sm" className="shrink-0" aria-label={`All articles (${articles.length})`}>
            <span className="hidden sm:inline">All articles</span>
            <span className="hidden tabular-nums opacity-80 sm:inline">· {articles.length}</span> <ArrowRight className="size-4" />
          </MagicLink>
        </div>

        <div className="reveal grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)]">
          {/* Poster: the lead story, with white tabs cut into the photo */}
          <article className="group/lead relative rounded-[30px] bg-white p-2.5 shadow-[0_30px_60px_-40px_rgb(14_31_77/0.55)] ring-1 ring-line/70 sm:p-3">
            <div className="relative isolate h-full min-h-[26rem] overflow-hidden rounded-[22px] sm:min-h-[30rem]">
              <Image src={lead.image} alt="" fill sizes="(min-width:1024px) 720px, 100vw" className="-z-10 object-cover transition-transform duration-[1400ms] ease-out group-hover/lead:scale-[1.05]" />
              <span aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-tile-midnight/55 via-transparent to-tile-midnight/10" />

              {/* Top-left tab: brand + topic */}
              <div className="notch-tab notch-tl absolute top-0 left-0 flex items-center gap-3 rounded-br-[24px] py-3 pr-5 pl-3 sm:py-4 sm:pr-6 sm:pl-4">
                <Image src="/brand/mark.png" alt="" width={44} height={44} className="size-10 object-contain sm:size-11" />
                <span className="leading-tight">
                  <span className="block text-[13px] font-black text-tile-navy sm:text-[14px]">Learning Hub</span>
                  <span className="mt-0.5 block text-[11.5px] font-bold text-brand">{lead.topic} · <time dateTime={lead.date}>{formatDate(lead.date)}</time></span>
                </span>
              </div>

              {/* Bottom-left tab: the headline */}
              <div className="notch-tab notch-bl absolute bottom-0 left-0 max-w-[82%] rounded-tr-[24px] pt-4 pr-6 pb-1 pl-3 sm:max-w-[72%] sm:pt-5 sm:pr-8 sm:pl-4">
                <h3 className="line-clamp-3 text-[clamp(1.2rem,2vw,1.85rem)] leading-[1.08] font-black tracking-tight text-ink">
                  <Link href={`/blog/${lead.slug}`} className={cn(cover, "after:rounded-[30px] focus-visible:after:ring-brand/60")}>{lead.title}</Link>
                </h3>
              </div>

              {/* Floating pills */}
              <div className="absolute right-4 bottom-4 hidden flex-col items-end gap-2 sm:flex">
                <span className="flex items-center gap-2 rounded-full bg-white py-1.5 pr-1.5 pl-4 text-[13px] font-bold text-ink shadow-[0_10px_24px_-12px_rgb(0_0_0/0.6)]">
                  Read article
                  <span className="grid size-7 place-items-center rounded-full bg-brand text-white transition-transform duration-300 group-hover/lead:rotate-[-45deg]">
                    <ArrowRight className="size-4" />
                  </span>
                </span>
                <span className="flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-[13px] font-bold text-ink tabular-nums shadow-[0_10px_24px_-12px_rgb(0_0_0/0.6)]">
                  <Clock aria-hidden className="size-3.5 text-brand" /> {lead.minutes} min read
                </span>
              </div>
            </div>
          </article>

          {/* Programme: everything in the Learning Hub */}
          <div className="flex min-w-0 flex-col rounded-[30px] bg-white p-5 shadow-[0_30px_60px_-40px_rgb(14_31_77/0.55)] ring-1 ring-line/70 sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <h3 className="text-[clamp(1.5rem,2.6vw,2.3rem)] leading-[1.02] font-black tracking-tight text-ink uppercase">
                Learn. Test.<br />
                <span className="text-brand">Compete.</span>
              </h3>
              <Link href="/learn" className="group/hub flex shrink-0 items-center gap-2 rounded-full py-1.5 pr-1.5 pl-4 text-[13px] font-bold text-tile-navy ring-1 ring-line transition-colors hover:bg-soft">
                Learning Hub
                <span className="grid size-7 place-items-center rounded-full bg-tile-navy text-tile-yellow transition-transform duration-300 group-hover/hub:translate-x-0.5">
                  <ArrowRight className="size-4" />
                </span>
              </Link>
            </div>

            {/* Segmented stat strip: real counts from the Learning Hub data */}
            <ul className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-[20px] bg-line ring-1 ring-line sm:grid-cols-4">
              {stats.map((s, i) => (
                <li key={s.label}>
                  <Link href={s.href} className={cn("flex h-full items-center gap-2.5 px-4 py-3.5 transition-colors", i === 0 ? "bg-tile-navy text-white hover:bg-brand-strong" : "bg-white text-tile-navy hover:bg-soft")}>
                    <b className={cn("text-[clamp(1.5rem,2.2vw,2rem)] leading-none font-black tabular-nums", i === 0 && "text-tile-yellow")}>{s.value}</b>
                    <span className="text-[12px] leading-tight font-bold">{s.label}</span>
                  </Link>
                </li>
              ))}
            </ul>

            {/* Tiles: recipes, CircuitForge, lab guides, upcoming competitions, more insights */}
            <ul className="mt-5 grid grid-cols-3 gap-2.5 sm:grid-cols-4 xl:grid-cols-6">
              {tiles.map((t) => (
                <li key={t.key}>
                  <Link href={t.href} className="group/tile flex h-full flex-col overflow-hidden rounded-[16px] bg-soft ring-1 ring-line/60 transition-[translate,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_30px_-18px_rgb(14_31_77/0.6)]">
                    <span className="relative block aspect-square overflow-hidden">{t.visual}</span>
                    <span className="mx-2 mt-2 mb-2.5 line-clamp-2 text-center text-[12px] leading-tight font-bold text-ink">{t.label}</span>
                  </Link>
                </li>
              ))}
            </ul>

            {upcoming.length > 0 && (
              <p className="mt-auto flex min-w-0 items-center gap-2 pt-4 text-[12.5px] font-semibold whitespace-nowrap text-ink-2">
                <CalendarDays aria-hidden className="size-4 text-brand" />
                Next up: <Link href={competitionPath(upcoming[0].c.slug)} className="min-w-0 truncate font-bold text-tile-navy hover:underline">{upcoming[0].c.title}</Link>
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
