import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, BookOpen, CircuitBoard, Trophy, UsersRound } from "lucide-react";
import { memberSignOut } from "@/lib/account/actions";
import { activityLabels, kindLabels, statusLabels, type Portfolio, type PortfolioEntry, type PortfolioEvent } from "@/lib/account/portfolio";
import { engineeringPaths, type MemberProfile } from "@/lib/account/profile";
import { competitionPath, teamChallengePath } from "@/lib/challenges/catalog";
import { sharedProjectPath } from "@/lib/learning-hub/project-sharing";
import { PortfolioCalendar } from "./portfolio-calendar";
import { PortfolioEditor, PortfolioEntryControls, PortfolioEventPicker, PortfolioProjectPicker } from "./portfolio-controls";

type Identity = Pick<MemberProfile, "name" | "path" | "discipline">;
type Props = { member: Identity; portfolio: Portfolio; owner?: { email: string; events: PortfolioEvent[] } };
const titles = { recipe: BookOpen, circuit: CircuitBoard, challenge: UsersRound, competition: Trophy };
const tints = { recipe: "bg-tile-butter", circuit: "bg-tile-sky", challenge: "bg-tile-butter", competition: "bg-tile-sky" };
const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Asia/Dhaka" });
const section = "scroll-mt-40 rounded-[26px] border border-line bg-white p-5 shadow-[0_16px_35px_-30px_rgb(13_25_51/0.45)] sm:p-7";
const heading = "text-2xl font-black tracking-tight text-ink sm:text-3xl";
const coverButton = "inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/30 bg-white/5 px-4 text-sm font-bold text-white hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tile-yellow";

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

export function PortfolioView({ member, portfolio, owner }: Props) {
  const { entries, activity } = portfolio;
  const projects = entries.filter(({ status }) => !status);
  const events = entries.filter(({ status }) => Boolean(status));
  const completed = events.filter(({ status }) => status === "completed").length;
  const initials = member.name.trim().split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join("").toUpperCase();
  return (
    <div className="container-x py-5 sm:py-9 lg:py-12">
      <div className="mx-auto grid max-w-7xl gap-5 sm:gap-7">
        <header className="relative isolate grid overflow-hidden rounded-[28px] border border-[#213353] bg-[#101d38] text-white shadow-[0_24px_60px_-34px_rgb(13_25_51/0.7)] md:grid-cols-[1.15fr_0.85fr]">
          <div className="min-w-0 self-center p-6 sm:p-9 lg:p-12">
            <p className="flex flex-wrap items-center gap-x-2 text-sm font-bold text-tile-yellow"><span>{engineeringPaths[member.path]}</span>{member.discipline && <span className="min-w-0 text-blue-100 wrap-anywhere">· {member.discipline}</span>}</p>
            <h1 className="mt-2 max-w-[18ch] text-[clamp(2.3rem,6vw,5.15rem)] leading-[1.02] font-black tracking-[-0.06em] wrap-anywhere">{member.name}</h1>
            {portfolio.headline && <p className="mt-4 max-w-xl text-lg leading-snug font-semibold text-blue-50 wrap-anywhere sm:text-xl">{portfolio.headline}</p>}
            <div className="mt-6 flex flex-wrap gap-2.5">
              {owner && <PortfolioEditor member={member} portfolio={{ headline: portfolio.headline, bio: portfolio.bio, skills: portfolio.skills, published: portfolio.published }} />}
              {owner && <Link href="/learn" className={coverButton}>Learning Hub <ArrowUpRight aria-hidden className="size-4" /></Link>}
              <Link href="#portfolio-projects" className={coverButton}>View projects <ArrowDown aria-hidden className="size-4" /></Link>
              {owner && portfolio.published && portfolio.handle && <Link href={`/portfolio/${portfolio.handle}`} className={coverButton}>Open public portfolio <ArrowUpRight aria-hidden className="size-4" /></Link>}
            </div>
          </div>
          <div aria-hidden className="relative min-h-44 overflow-hidden border-t border-white/10 sm:min-h-56 md:min-h-[24rem] md:border-t-0 md:border-l">
            <Image src="/images/learning/circuit-forge.webp" alt="" fill loading="eager" sizes="(min-width: 1320px) 535px, (min-width: 768px) 40vw, 100vw" className="object-cover object-[60%_52%]" />
            <div className="absolute inset-0 bg-linear-to-br from-[#101d38]/65 to-[#101d38]/5" />
            <div className="absolute right-5 bottom-5 grid size-20 place-items-center rounded-2xl border border-white/45 bg-[#172947]/85 text-2xl font-black tracking-tight text-tile-yellow shadow-xl backdrop-blur-sm sm:right-8 sm:bottom-8 sm:size-24 sm:text-3xl">{initials}</div>
          </div>
        </header>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-2xl border border-line bg-soft/55 px-3 py-1.5 sm:px-5">
          <nav aria-label="Portfolio sections" className="flex flex-wrap gap-x-4 gap-y-0.5 text-sm font-bold text-brand-strong sm:gap-x-6">
            {[["about", "About"], ["projects", "Projects"], ["participation", "Participation"], ["activity", "Activity"]].map(([id, label]) => <Link key={id} href={`#portfolio-${id}`} className="inline-flex min-h-11 items-center hover:underline focus-visible:outline-2 focus-visible:outline-brand">{label}</Link>)}
          </nav>
          {owner && <form action={memberSignOut}><button className="min-h-11 rounded-lg px-2 text-sm font-bold text-ink-2 hover:text-brand-strong focus-visible:outline-2 focus-visible:outline-brand">Sign out</button></form>}
        </div>

        <section id="portfolio-about" aria-labelledby="portfolio-about-title" className={`${section} grid gap-6 lg:grid-cols-[1.5fr_1fr]`}>
          <div className="min-w-0">
            <h2 id="portfolio-about-title" className={heading}>About & skills</h2>
            {portfolio.bio && <p className="mt-3 whitespace-pre-wrap leading-relaxed text-ink-2 wrap-anywhere">{portfolio.bio}</p>}
            {portfolio.skills.length > 0 && <ul aria-label="Engineering skills" className="mt-4 flex flex-wrap gap-2">{portfolio.skills.map((skill) => <li key={skill} className="rounded-full border border-line bg-soft px-3 py-1.5 text-sm font-semibold text-ink">{skill}</li>)}</ul>}
            {owner && !portfolio.bio && portfolio.skills.length === 0 && <p className="mt-3 text-sm leading-relaxed text-ink-2">Use Edit profile to add your interests, tools and engineering skills.</p>}
            {owner && <p className="mt-4 text-sm text-subtle">Account email <span className="font-semibold text-ink-2 wrap-anywhere">{owner.email}</span></p>}
          </div>
          <dl className="grid grid-cols-3 gap-2 self-start sm:gap-3">
            {[{ label: "Projects", value: projects.length }, { label: "Events", value: events.length }, { label: "Completed events", value: completed }].map(({ label, value }) => <div key={label} className="min-w-0 rounded-xl bg-soft px-2 py-3 text-center sm:px-4 sm:py-4"><dt className="text-xs font-semibold text-ink-2 sm:text-sm">{label}</dt><dd className="mt-1 text-2xl font-black text-ink tabular-nums sm:text-3xl">{value}</dd></div>)}
          </dl>
        </section>

        <section id="portfolio-projects" aria-labelledby="portfolio-projects-title" className={`${section} grid gap-4`}>
          <h2 id="portfolio-projects-title" className={heading}>Projects</h2>
          {owner && <PortfolioProjectPicker />}
          {projects.length ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{projects.map((entry) => <EntryCard key={entry.id} entry={entry} editable={Boolean(owner)} />)}</div> : <p className="text-sm text-ink-2">No projects added yet.</p>}
        </section>

        <section id="portfolio-participation" aria-labelledby="portfolio-participation-title" className={`${section} grid gap-4`}>
          <div><h2 id="portfolio-participation-title" className={heading}>Challenges & competitions</h2>{!owner && <p className="mt-2 text-sm text-ink-2">Participation is recorded by the portfolio owner.</p>}</div>
          {owner && <PortfolioEventPicker events={owner.events} />}
          {events.length ? <div className="grid gap-3 sm:grid-cols-2">{events.map((entry) => <EntryCard key={entry.id} entry={entry} editable={Boolean(owner)} />)}</div> : <p className="text-sm text-ink-2">No participation recorded yet.</p>}
        </section>

        <section id="portfolio-activity" aria-labelledby="portfolio-activity-title" className={`${section} grid gap-4`}>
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
