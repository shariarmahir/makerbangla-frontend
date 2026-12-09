import Link from "next/link";
import { BookOpen, ChevronDown, Cpu, GraduationCap, LayoutGrid, Trophy, UsersRound, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";

/** Learning Hub topics. Brand palette only: alternating sky / butter tints in menus, navy + yellow for the current page. */
const topics = [
  { key: "overview", title: "Overview", subtitle: "Explore every learning path", href: "/learn", Icon: LayoutGrid, fill: "bg-tile-sky/55" },
  { key: "circuit-forge", title: "CircuitForge", subtitle: "Build and test virtual circuits", href: "/learn/engineering-lab", Icon: Cpu, fill: "bg-tile-butter/70" },
  { key: "recipes", title: "Circuit recipes", subtitle: "Follow a hands-on project", href: "/learn/recipes", Icon: BookOpen, fill: "bg-tile-sky/55" },
  { key: "projects", title: "Maker projects", subtitle: "Complete builds, step by step", href: "/learn/projects", Icon: Wrench, fill: "bg-tile-butter/70" },
  { key: "guides", title: "Lab guides", subtitle: "Find equipment by department", href: "/learn/lab-guides", Icon: GraduationCap, fill: "bg-tile-sky/55" },
  { key: "challenges", title: "Team challenges", subtitle: "Join a MakerBangla build", href: "/learn/challenges", Icon: UsersRound, fill: "bg-tile-butter/70" },
  { key: "competitions", title: "Competitions", subtitle: "Find engineering events", href: "/learn/competitions", Icon: Trophy, fill: "bg-tile-sky/55" },
] as const;

type Topic = (typeof topics)[number]["key"];

function TopicLinks({ active }: { active: Topic }) {
  return (
    <>
      {topics.map(({ key, title, href, Icon }) => {
        const on = key === active;
        return (
          <li key={key} className="min-w-0">
            <Link
              href={href}
              aria-current={on ? "page" : undefined}
              className={cn(
                "learning-topic group/topic flex h-full min-h-11 items-center gap-2 rounded-[14px] px-2.5 py-2 text-[13.5px] font-black transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-strong sm:px-3",
                on ? "bg-tile-navy text-tile-yellow shadow-[0_10px_22px_-12px_rgb(14_31_77/0.8)]" : "text-tile-navy hover:bg-tile-sky/55",
              )}
            >
              <span className={cn("grid size-7 shrink-0 place-items-center rounded-full transition-colors", on ? "bg-white/12" : "bg-tile-sky/60 text-brand-strong group-hover/topic:bg-white")}>
                <Icon aria-hidden className="size-3.5" />
              </span>
              <span className="min-w-0 truncate">{title}</span>
            </Link>
          </li>
        );
      })}
    </>
  );
}

export function LearningNav({ active }: { active: Topic }) {
  const topic = topics.find(({ key }) => key === active);
  return (
    <nav aria-label="Learning Hub topics" className="mb-5 sm:mb-7">
      <details className="group rounded-[18px] bg-white/85 shadow-[0_14px_34px_-26px_rgb(14_31_77/0.55)] ring-1 ring-line backdrop-blur sm:hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 rounded-[18px] px-4 py-2 text-sm text-tile-navy focus-visible:outline-2 focus-visible:outline-brand-strong [&::-webkit-details-marker]:hidden">
          <span className="flex flex-wrap items-baseline gap-x-2"><span className="font-black">Learning Hub</span><span className="font-semibold text-brand-strong">{topic?.title}</span></span>
          <ChevronDown aria-hidden className="size-4 shrink-0 transition-transform group-open:rotate-180" />
        </summary>
        <ul className="grid grid-cols-2 gap-1 border-t border-line p-1.5">
          <TopicLinks active={active} />
        </ul>
      </details>
      <ul className="hidden gap-1 rounded-[20px] bg-white/85 p-1.5 shadow-[0_18px_40px_-30px_rgb(14_31_77/0.6)] ring-1 ring-line backdrop-blur sm:grid sm:grid-cols-4 lg:grid-cols-7">
        <TopicLinks active={active} />
      </ul>
    </nav>
  );
}

export function LearningMenu() {
  return (
    <>
      <div className="flex items-center justify-between gap-4 border-b border-line bg-soft px-4 py-3 normal-case tracking-normal">
        <p className="text-sm font-black text-ink">Learning Hub</p>
        <Link href="/blog" className="text-xs font-bold text-brand-strong hover:underline">Tech Insights</Link>
      </div>
      <ul className="grid grid-cols-2 gap-1.5 p-2.5 normal-case tracking-normal">
        {topics.map(({ key, title, subtitle, href, Icon, fill }) => (
          <li key={key}>
            <Link href={href} className={cn("learning-topic flex h-full items-center gap-2.5 rounded-xl p-2.5 focus-visible:outline-2 focus-visible:outline-brand", fill)}>
              <Icon aria-hidden className="size-4 shrink-0 text-brand-strong" />
              <span className="grid min-w-0 gap-0.5">
                <span className="text-xs font-black text-tile-navy">{title}</span>
                <span className="text-[12px] leading-tight font-medium text-tile-navy/70">{subtitle}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

export function LearningBreadcrumb({ trail }: { trail: readonly { title: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm text-subtle">
      <Link href="/learn" className="font-semibold hover:text-brand-strong hover:underline">Learning Hub</Link>
      {trail.map(({ title, href }) => (
        <span key={title} className="inline-flex min-w-0 flex-wrap items-center gap-2">
          <span aria-hidden>/</span>
          {href ? <Link href={href} className="hover:text-brand-strong hover:underline">{title}</Link> : <span aria-current="page" className="font-semibold text-ink">{title}</span>}
        </span>
      ))}
    </nav>
  );
}
