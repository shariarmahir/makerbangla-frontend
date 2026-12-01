import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalendarDays, Globe2, GraduationCap, Mail, Tag, Trophy } from "lucide-react";
import { Suspense } from "react";
import { ShareLinks } from "@/components/learn/challenges/share-links";
import { LearningBreadcrumb, LearningNav } from "@/components/learn/navigation";
import { learningFeaturePath, type LearningSearchParams } from "@/lib/account/profile";
import { requireLearningMember } from "@/lib/account/service";
import { canShareCompetition, competitions, competitionPath } from "@/lib/challenges/catalog";
import { getCompetitionRegistration } from "@/lib/challenges/registration";
import { site } from "@/lib/site";

type Props = { params: Promise<{ slug: string }>; searchParams: LearningSearchParams };

export function generateStaticParams() {
  return competitions.map(({ slug }) => ({ slug }));
}

async function resolveCompetition(params: Props["params"]) {
  const { slug } = await params;
  const competition = competitions.find((item) => item.slug === slug);
  if (!competition) notFound();
  return competition;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { title, summary: description, slug } = await resolveCompetition(params);
  const url = competitionPath(slug);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", siteName: site.name, title, description, url },
    twitter: { card: "summary_large_image", title, description },
  };
}

async function CompetitionDetails({ params, searchParams }: Props) {
  const competition = await resolveCompetition(params);
  const path = competitionPath(competition.slug);
  const feature = (await searchParams).feature;
  const registering = feature === "register";
  const sharing = feature === "share" && canShareCompetition(competition.slug);
  if (registering || sharing) await requireLearningMember(learningFeaturePath(path, registering ? "register" : "share"));
  const registration = registering ? getCompetitionRegistration(competition.slug) : undefined;
  const helpSubject = encodeURIComponent(`Competition directory question — ${competition.title}`);
  const facts = [
    { Icon: CalendarDays, label: "Schedule", value: competition.timing },
    { Icon: GraduationCap, label: "Eligibility", value: competition.eligibility },
    { Icon: Tag, label: "Entry fee", value: competition.fee },
    { Icon: Trophy, label: "Awards and recognition", value: competition.recognition },
  ];

  return (
    <>
      <LearningBreadcrumb trail={[{ title: "Competitions", href: "/learn/competitions" }, { title: competition.title }]} />

      <header className="relative isolate overflow-hidden rounded-[28px] bg-tile-navy p-5 text-white sm:p-10 lg:p-14">
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_88%_15%,var(--color-tile-blue),transparent_62%)]" />
        <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm font-bold text-tile-yellow">
          <span>{competition.scope}</span><span aria-hidden>·</span><span>{competition.category}</span>
        </p>
        <h1 className="mt-3 max-w-4xl text-[clamp(2rem,5vw,4.25rem)] leading-[1.06] font-black tracking-tight text-balance">{competition.title}</h1>
        <p className="mt-3 font-semibold text-white/90">Organized by {competition.organizer}</p>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-white/85">{competition.summary}</p>
        <a href={registration?.source ?? learningFeaturePath(path, "register")} target={registration ? "_blank" : undefined} rel={registration ? "noopener noreferrer" : undefined} className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-tile-yellow px-4 py-2 text-sm font-bold text-tile-navy hover:bg-tile-butter focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tile-yellow">
          <Globe2 aria-hidden className="size-4" /> {registration ? "Open organizer’s website" : "Registration details"}
        </a>
      </header>

      <div className="mt-7 grid items-start gap-5 pb-10 sm:mt-9 lg:grid-cols-[1.5fr_1fr]">
        <section aria-labelledby="event-facts" className="rounded-2xl border border-line bg-white p-5 sm:p-7">
          <h2 id="event-facts" className="text-2xl font-black tracking-tight text-ink">Event information</h2>
          <dl className="mt-3 divide-y divide-line">
            {facts.map(({ Icon, label, value }) => value && (
              <div key={label} className="grid grid-cols-[auto_1fr] gap-x-3 py-3">
                <Icon aria-hidden className="mt-0.5 size-5 text-brand-strong" />
                <div>
                  <dt className="font-bold text-ink">{label}</dt>
                  <dd className="mt-0.5 leading-relaxed text-ink-2">{value}</dd>
                </div>
              </div>
            ))}
          </dl>
        </section>
        <aside className="grid gap-3">
          <section aria-labelledby="event-next-steps" className="rounded-2xl border border-line bg-soft p-5 sm:p-7">
            <h2 id="event-next-steps" className="text-xl font-black tracking-tight text-ink">How to take part</h2>
            <p className="mt-2 leading-relaxed text-ink-2">{registration?.nextStep ?? "Open registration details with your MakerBangla account."}</p>
            <p className="mt-3 text-sm leading-relaxed text-subtle">The organizer handles registration. Check its latest rules, dates and requirements before applying.</p>
            <a href={`mailto:${site.email}?subject=${helpSubject}`} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-bold text-brand-strong hover:underline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-brand">
              <Mail aria-hidden className="size-4" /> Ask MakerBangla about this listing
            </a>
          </section>
        </aside>
      </div>
      {sharing && <div id="share" className="scroll-mt-36 rounded-2xl border border-line bg-soft p-5">
        <ShareLinks title={competition.title} path={path} />
      </div>}
    </>
  );
}

export default function CompetitionPage({ params, searchParams }: Props) {
  return (
    <div className="container-x pt-5 pb-16 sm:pt-8">
      <LearningNav active="competitions" />
      <Suspense fallback={<div aria-hidden className="h-80 rounded-[28px] bg-soft" />}>
        <CompetitionDetails params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
