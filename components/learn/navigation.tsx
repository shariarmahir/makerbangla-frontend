import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const topics = [
  { key: "overview", title: "Overview", subtitle: "Explore every learning path", href: "/learn", color: "text-slate-800", fill: "bg-slate-200", glow: "#94a3b8" },
  { key: "circuit-forge", title: "CircuitForge", subtitle: "Build and test virtual circuits", href: "/learn/engineering-lab", color: "text-blue-800", fill: "bg-blue-100", glow: "#60a5fa" },
  { key: "recipes", title: "Circuit recipes", subtitle: "Follow a hands-on project", href: "/learn/recipes", color: "text-violet-800", fill: "bg-violet-100", glow: "#a78bfa" },
  { key: "guides", title: "Lab guides", subtitle: "Find equipment by department", href: "/learn/lab-guides", color: "text-teal-800", fill: "bg-teal-100", glow: "#2dd4bf" },
  { key: "challenges", title: "Team challenges", subtitle: "Join a Makerbangla build", href: "/learn/challenges", color: "text-orange-900", fill: "bg-orange-100", glow: "#fb923c" },
  { key: "competitions", title: "Competitions", subtitle: "Find engineering events", href: "/learn/competitions", color: "text-rose-800", fill: "bg-rose-100", glow: "#fb7185" },
] as const;

type Topic = (typeof topics)[number]["key"];

function TopicLinks({ active }: { active: Topic }) {
  return (
    <>
      {topics.map(({ key, title, href, color, fill, glow }) => (
        <li key={key} className="min-w-0">
          <Link href={href} style={{ "--topic-glow": glow } as React.CSSProperties} aria-current={key === active ? "page" : undefined} className={cn(
            "learning-topic flex h-full min-h-11 items-center rounded-xl px-2.5 py-2 text-sm font-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-strong sm:px-3",
            color, fill, key === active && "ring-2 ring-current ring-inset",
          )}>
            {title}
          </Link>
        </li>
      ))}
    </>
  );
}

export function LearningNav({ active }: { active: Topic }) {
  const topic = topics.find(({ key }) => key === active);
  return (
    <nav aria-label="Learning Hub topics" className="mb-5 sm:mb-7">
      <details className="group rounded-2xl border border-line bg-soft/80 sm:hidden">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand-strong [&::-webkit-details-marker]:hidden">
          <span className="flex flex-wrap items-baseline gap-x-2"><span className="font-bold">Learning Hub</span><span className="text-subtle">{topic?.title}</span></span>
          <ChevronDown aria-hidden className="size-4 shrink-0 transition-transform group-open:rotate-180" />
        </summary>
        <ul className="grid grid-cols-2 gap-1.5 border-t border-line p-2">
          <TopicLinks active={active} />
        </ul>
      </details>
      <ul className="hidden gap-1.5 rounded-2xl border border-line bg-soft/80 p-2 sm:grid sm:grid-cols-3 lg:grid-cols-6">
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
        {topics.map(({ key, title, subtitle, href, color, fill, glow }) => (
          <li key={key}>
            <Link href={href} style={{ "--topic-glow": glow } as React.CSSProperties} className={cn("learning-topic flex h-full items-center rounded-xl p-2.5 focus-visible:outline-2 focus-visible:outline-brand", fill)}>
              <span className="grid min-w-0 gap-0.5">
                <span className={cn("text-xs font-black", color)}>{title}</span>
                <span className="text-[11px] font-medium leading-tight text-subtle">{subtitle}</span>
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
