import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, BookOpen, CircuitBoard, Trophy, UsersRound } from "lucide-react";
import { MagicLink } from "@/components/ui/magic-button";
import { recipes } from "@/lib/data/learning";
import { memberSignOut } from "@/lib/account/actions";
import { activityLabels, kindLabels, statusLabels, type Portfolio, type PortfolioEntry, type PortfolioEvent } from "@/lib/account/portfolio";
import { engineeringPaths, type MemberProfile } from "@/lib/account/profile";
import { competitionPath, teamChallengePath } from "@/lib/challenges/catalog";
import { sharedProjectPath } from "@/lib/learning-hub/project-sharing";
import { PortfolioCalendar } from "./portfolio-calendar";
import { PortfolioEditor, PortfolioEntryControls, PortfolioEventPicker, PortfolioPhoto, PortfolioProjectPicker } from "./portfolio-controls";

type Identity = Pick<MemberProfile, "name" | "path" | "discipline">;
type Props = { member: Identity; portfolio: Portfolio; owner?: { email: string; events: PortfolioEvent[] } };
const titles = { recipe: BookOpen, circuit: CircuitBoard, challenge: UsersRound, competition: Trophy };
const tints = { recipe: "bg-tile-butter", circuit: "bg-tile-sky", challenge: "bg-tile-butter", competition: "bg-tile-sky" };
const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Asia/Dhaka" });
const section = "scroll-mt-40 rounded-[26px] border border-line bg-white p-5 shadow-[0_16px_35px_-30px_rgb(13_25_51/0.45)] sm:p-7";
const heading = "text-2xl font-black tracking-tight text-ink sm:text-3xl";

function EntryCard({ entry, editable }: { entry: PortfolioEntry; editable: boolean }) {
  const Icon = titles[entry.kind];
  const href = entry.snapshot ? `${sharedProjectPath}#${entry.snapshot}`
    : entry.kind === "competition" ? competitionPath(entry.source) : teamChallengePath(entry.source);
  return (
    <article className="flex h-full min-w-0 flex-col rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={`inline-flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-bold text-ink ${tints[entry.kind]}`}><Icon aria-hidden className="size-4" />{kindLabels[entry.kind]}</span>
        {entry.status && <span className="rounded-full bg-soft px-2.5 py-1 text-xs font-bold text-ink-2">{statusLabels[entry.status]}</span>}
      </div>
      <h3 className="mt-3 text-lg leading-tight font-black tracking-tight text-ink wrap-anywhere">{entry.title}</h3>
      {entry.summary && <p className="mt-2 mb-2 text-sm leading-relaxed text-ink-2 wrap-anywhere">{entry.summary}</p>}
      <div className="mt-auto pt-2">
        <a href={href} className="inline-flex min-h-10 items-center gap-1.5 text-sm font-bold text-brand-strong hover:underline focus-visible:outline-2 focus-visible:outline-brand">{entry.kind === "recipe" ? "View recipe" : entry.kind === "circuit" ? "View design" : "Event details"}<ArrowUpRight aria-hidden className="size-4" /></a>
        {editable && <PortfolioEntryControls entry={entry} />}
      </div>
    </article>
  );
}

/** 4×4 mirrored pixel mark from the name — a stable signature on the name plate (decorative). */
function PixelMark({ seed }: { seed: string }) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const cells = Array.from({ length: 16 }, (_, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const src = col < 2 ? col : 3 - col; // mirror left ↔ right
    return (h >>> (row * 2 + src)) & 1;
  });
  return (
    <span aria-hidden className="grid size-9 shrink-0 grid-cols-4 gap-px">
      {cells.map((on, i) => <span key={i} className={on ? "bg-white" : "bg-transparent"} />)}
    </span>
  );
}

function PersonaCard({ Icon, title, items, empty }: { Icon: typeof BookOpen; title: string; items: string[]; empty: string }) {
  return (
    <section className="flex min-w-0 flex-col rounded-[22px] bg-white p-5 shadow-[0_16px_40px_-34px_rgb(13_25_51/0.45)] ring-1 ring-line/60 sm:p-6">
      <h2 className="flex items-center gap-3 text-[17px] font-semibold tracking-tight text-ink">
        <span className="grid size-9 place-items-center rounded-full bg-tile-sky/55 text-brand-strong"><Icon aria-hidden className="size-4" /></span>
        {title}
      </h2>
      {items.length ? (
        <ul className="mt-4 grid gap-1.5 pl-1 text-[13.5px] leading-snug text-ink-2">
          {items.map((item) => <li key={item} className="flex gap-2.5 wrap-anywhere"><span aria-hidden className="mt-[0.5em] size-1 shrink-0 rounded-full bg-ink-2" />{item}</li>)}
        </ul>
      ) : <p className="mt-4 text-[13.5px] text-subtle">{empty}</p>}
    </section>
  );
}

const meterTones = [
  { on: "bg-brand-strong", off: "bg-brand-strong/15" },
  { on: "bg-tile-yellow", off: "bg-tile-yellow/25" },
  { on: "bg-tile-blue/70", off: "bg-tile-blue/15" },
];

function Insight({ label, pct, caption, tone }: { label: string; pct: number; caption: string; tone: number }) {
  const t = meterTones[tone];
  const filled = Math.round(pct / 5);
  return (
    <li className="flex min-w-0 flex-col rounded-[22px] bg-white p-5 shadow-[0_16px_40px_-34px_rgb(13_25_51/0.45)] ring-1 ring-line/60 sm:p-6">
      <p className="text-[12px] font-semibold tracking-wide text-ink uppercase">{label}</p>
      <p className="mt-8 text-[clamp(2.2rem,3.6vw,2.8rem)] leading-none font-medium tracking-tight text-ink tabular-nums">{pct}%</p>
      <div role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={label} className="mt-4 flex h-7 gap-[3px]">
        {Array.from({ length: 20 }, (_, i) => <span key={i} className={`flex-1 rounded-full ${i < filled ? t.on : t.off}`} />)}
      </div>
      <p className="mt-4 text-[13.5px] leading-snug text-ink-2">{caption}</p>
    </li>
  );
}

const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 100) : 0);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function PortfolioView({ member, portfolio, owner }: Props) {
  const { entries, activity } = portfolio;
  const projects = entries.filter(({ status }) => !status);
  const events = entries.filter(({ status }) => Boolean(status));
  const completed = events.filter(({ status }) => status === "completed").length;
  const initials = member.name.trim().split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join("").toUpperCase();
  const role = engineeringPaths[member.path].toLowerCase();
  const article = /^[aeiou]/.test(role) ? "an" : "a";
  const recipeIds = new Set(entries.filter((e) => e.kind === "recipe").map((e) => e.source));
  const since = Date.parse(`${portfolio.today}T00:00:00Z`) - 29 * 86_400_000;
  const activeDays = new Set(activity.filter((a) => Date.parse(`${a.day}T00:00:00Z`) >= since).map((a) => a.day)).size;
  const counts = [
    { Icon: BookOpen, n: entries.filter((e) => e.kind === "recipe").length, label: "recipes" },
    { Icon: CircuitBoard, n: entries.filter((e) => e.kind === "circuit").length, label: "CircuitForge designs" },
    { Icon: UsersRound, n: entries.filter((e) => e.kind === "challenge").length, label: "team challenges" },
    { Icon: Trophy, n: entries.filter((e) => e.kind === "competition").length, label: "competitions" },
  ];
  return (
    <div className="container-x py-8 sm:py-12 lg:py-16">
      <div className="mx-auto grid max-w-6xl gap-5 sm:gap-7">
        <div data-ruler-label="Profile" className="grid gap-5 sm:gap-7">
        {/* Statement */}
        <p className="max-w-[46ch] text-[clamp(1.3rem,2.3vw,1.85rem)] leading-[1.25] font-medium tracking-[-0.02em] text-ink lg:ml-[22%] lg:indent-[12%]">
          {member.name} is {article} {role}{member.discipline ? ` in ${member.discipline}` : ""}{" "}
          <span className="text-brand-strong">{entries.length ? `building ${plural(projects.length, "project")} and following ${plural(events.length, "event")}` : "just getting started"}</span>{" "}
          on the Makerbangla Learning Hub.
        </p>
        {owner && (
          <div className="flex flex-wrap items-center gap-3 lg:ml-[22%]">
            <PortfolioEditor member={member} portfolio={{ headline: portfolio.headline, bio: portfolio.bio, skills: portfolio.skills, published: portfolio.published }} />
            <MagicLink href="/learn" variant="light" size="sm">Learning Hub <ArrowUpRight className="size-4" /></MagicLink>
            {portfolio.published && portfolio.handle && <MagicLink href={`/portfolio/${portfolio.handle}`} variant="light" size="sm">Public portfolio <ArrowUpRight className="size-4" /></MagicLink>}
            <form action={memberSignOut}><button className="min-h-11 rounded-lg px-2 text-sm font-bold text-ink-2 hover:text-brand-strong focus-visible:outline-2 focus-visible:outline-brand">Sign out</button></form>
          </div>
        )}

        {/* Persona: portrait card + three cards */}
        <div className="mt-6 grid gap-3 sm:mt-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="group/portrait relative isolate min-h-[26rem] overflow-hidden rounded-[24px] bg-linear-to-b from-[color-mix(in_oklab,var(--color-soft)_70%,white)] to-[color-mix(in_oklab,var(--color-line)_85%,var(--color-ink))] md:min-h-0">
            <span aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_35%,white,transparent_60%)] opacity-80" />
            <ul className="absolute top-4 left-4 flex gap-1.5">
              {counts.map(({ Icon, n, label }, i) => (
                <li key={label} title={`${n} ${label}`} className={`grid size-8 place-items-center rounded-lg shadow-sm ${i === 0 ? "bg-brand-strong text-white" : "bg-ink/75 text-white"}`}>
                  <Icon aria-hidden className="size-4" /><span className="sr-only">{n} {label}</span>
                </li>
              ))}
            </ul>
            {portfolio.photo ? (
              <>
                <Image src={portfolio.photo} alt={member.name} fill unoptimized sizes="(min-width:768px) 560px, 100vw" className="-z-10 object-cover object-[50%_22%] saturate-[0.92] transition-transform duration-[1.4s] ease-out group-hover/portrait:scale-[1.03]" />
                {/* Soft studio light from above, depth toward the name plate, a hairline inner edge */}
                <span aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_0%,rgb(255_255_255/0.18),transparent_55%)]" />
                <span aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-linear-to-t from-ink/70 via-ink/20 to-transparent" />
                <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-white/20 ring-inset" />
              </>
            ) : <p aria-hidden className="absolute inset-x-0 top-[46%] -translate-y-1/2 bg-linear-to-b from-ink from-30% to-ink/25 bg-clip-text text-center text-[clamp(7.5rem,17vw,13rem)] leading-[0.9] font-black tracking-[-0.06em] text-transparent select-none">{initials}</p>}
            {owner && <PortfolioPhoto hasPhoto={Boolean(portfolio.photo)} />}
            <div className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-4 rounded-2xl bg-ink/55 px-4 py-3.5 text-white ring-1 ring-white/15 backdrop-blur-md">
              <div className="min-w-0">
                <h1 className="truncate text-[19px] leading-tight font-medium">{member.name}</h1>
                <p className="mt-0.5 truncate text-[13px] text-white/70">{engineeringPaths[member.path]}{member.discipline ? ` · ${member.discipline}` : ""}</p>
              </div>
              <PixelMark seed={member.name} />
            </div>
          </div>

          <div className="grid gap-3 md:grid-rows-3">
            <PersonaCard Icon={BookOpen} title="About" items={[portfolio.headline, portfolio.bio].filter(Boolean)} empty={owner ? "Use Edit profile to add a headline and a short bio." : "No bio yet."} />
            <PersonaCard Icon={CircuitBoard} title="Skills" items={portfolio.skills.slice(0, 6)} empty={owner ? "Add your tools and engineering skills in Edit profile." : "No skills listed yet."} />
            <PersonaCard Icon={Trophy} title="Working on" items={entries.slice(0, 3).map((e) => `${e.title} — ${kindLabels[e.kind]}`)} empty="No projects or events added yet." />
          </div>
        </div>

        </div>

        {/* Progress */}
        <section data-ruler-label="Progress" aria-labelledby="portfolio-progress-title" className="mt-12 sm:mt-20">
          <h2 id="portfolio-progress-title" className="max-w-[34ch] text-[clamp(1.3rem,2.3vw,1.85rem)] leading-[1.25] font-medium tracking-[-0.02em] text-ink">
            Progress across the Learning Hub, from <span className="text-brand-strong">recipes and events to the days spent building</span>
          </h2>
          <ul className="mt-8 grid gap-3 sm:mt-12 md:grid-cols-3">
            <Insight label="Events completed" pct={pct(completed, events.length)} tone={0} caption={events.length ? `${completed} of ${plural(events.length, "recorded event")} completed` : "No challenges or competitions recorded yet"} />
            <Insight label="Recipes explored" pct={pct(recipeIds.size, recipes.length)} tone={1} caption={`${recipeIds.size} of ${recipes.length} circuit recipes added to this portfolio`} />
            <Insight label="Active days" pct={pct(activeDays, 30)} tone={2} caption={`Active on ${activeDays} of the last 30 days`} />
          </ul>
        </section>

        <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl border border-line bg-soft/55 px-3 py-1.5 sm:mt-12 sm:px-5">
          <nav aria-label="Portfolio sections" className="flex flex-wrap gap-x-4 gap-y-0.5 text-sm font-bold text-brand-strong sm:gap-x-6">
            {[["projects", "Projects"], ["participation", "Participation"], ["activity", "Activity"]].map(([id, label]) => <Link key={id} href={`#portfolio-${id}`} className="inline-flex min-h-11 items-center hover:underline focus-visible:outline-2 focus-visible:outline-brand">{label}</Link>)}
          </nav>
          {owner && <p className="ml-auto text-sm text-subtle">Signed in as <span className="font-semibold text-ink-2 wrap-anywhere">{owner.email}</span></p>}
        </div>

        <section data-ruler-label="Projects" id="portfolio-projects" aria-labelledby="portfolio-projects-title" className={`${section} grid gap-4`}>
          <h2 id="portfolio-projects-title" className={heading}>Projects</h2>
          {owner && <PortfolioProjectPicker />}
          {projects.length ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{projects.map((entry) => <EntryCard key={entry.id} entry={entry} editable={Boolean(owner)} />)}</div> : <p className="text-sm text-ink-2">No projects added yet.</p>}
        </section>

        <section data-ruler-label="Events" id="portfolio-participation" aria-labelledby="portfolio-participation-title" className={`${section} grid gap-4`}>
          <div><h2 id="portfolio-participation-title" className={heading}>Challenges & competitions</h2>{!owner && <p className="mt-2 text-sm text-ink-2">Participation is recorded by the portfolio owner.</p>}</div>
          {owner && <PortfolioEventPicker events={owner.events} />}
          {events.length ? <div className="grid gap-3 sm:grid-cols-2">{events.map((entry) => <EntryCard key={entry.id} entry={entry} editable={Boolean(owner)} />)}</div> : <p className="text-sm text-ink-2">No participation recorded yet.</p>}
        </section>

        <section data-ruler-label="Activity" id="portfolio-activity" aria-labelledby="portfolio-activity-title" className={`${section} grid gap-4`}>
          <h2 id="portfolio-activity-title" className={heading}>Activity</h2>
          <PortfolioCalendar history={activity} today={portfolio.today} />
          <div>
            <h3 className="text-lg font-black text-ink">Recent activity</h3>
            {activity.length ? <ol className="mt-3 divide-y divide-line">
              {activity.slice(0, 12).map((item) => <li key={`${item.entryId}-${item.action}`} className="flex flex-wrap items-baseline justify-between gap-2 py-3 text-sm"><span className="min-w-0 text-ink-2 wrap-anywhere">{activityLabels[item.action]} <strong className="text-ink">{item.title}</strong><span className="ml-2 text-xs text-subtle">{kindLabels[item.kind]}</span></span><time className="text-xs font-semibold text-subtle" dateTime={item.occurredAt}>{dateFormat.format(new Date(item.occurredAt))}</time></li>)}
            </ol> : <p className="mt-2 text-sm text-ink-2">Project additions and participation updates will appear here.</p>}
          </div>
        </section>
      </div>
    </div>
  );
}
