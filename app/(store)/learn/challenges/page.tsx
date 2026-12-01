import type { Metadata } from "next";
import Link from "next/link";
import { Clock3, Mail, UsersRound } from "lucide-react";
import { Suspense } from "react";
import { ProductVisual } from "@/components/product/product-visual";
import { LearningHero } from "@/components/learn/learning-hero";
import { LearningNav } from "@/components/learn/navigation";
import { MagicAnchor, MagicLink } from "@/components/ui/magic-button";
import { learningFeaturePath } from "@/lib/account/profile";
import { teamChallengePath } from "@/lib/challenges/catalog";
import { listPublishedChallenges } from "@/lib/challenges/published";
import { site } from "@/lib/site";
import { tones } from "@/lib/tones";
import { cn } from "@/lib/utils";

const title = "Engineering Team Challenges";
const description = "Explore MakerBangla team builds in circuit diagnosis, embedded electronics and robotics. Compare the briefs, entry terms and judging criteria.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/learn/challenges" },
  openGraph: { type: "website", siteName: site.name, title, description, url: "/learn/challenges" },
  twitter: { card: "summary_large_image", title, description },
};

async function PublishedChallengeCards() {
  const teamChallenges = await listPublishedChallenges();
  return (
    <ul className="mt-6 grid gap-4 md:grid-cols-3">
      {teamChallenges.map((challenge) => (
        <li key={challenge.slug} className="flex h-full min-w-0 flex-col rounded-2xl border border-line bg-white shadow-[0_16px_38px_-28px_rgb(14_31_77/0.35)]">
          <div className={cn("relative isolate min-h-44 overflow-hidden rounded-t-2xl", tones[challenge.tone].bg)}>
            <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgb(255_255_255/0.34),transparent_68%)]" />
            <ProductVisual slug={challenge.product} alt="" sizes="(min-width: 768px) 32vw, 90vw" inset="p-5" />
          </div>
          <div className="flex flex-1 flex-col p-5 sm:p-6">
            <p className="text-sm font-bold text-brand-strong">{challenge.track}</p>
            <h3 className="mt-1 text-xl leading-tight font-black tracking-tight text-ink">
              <Link href={teamChallengePath(challenge.slug)} className="rounded-sm hover:text-brand-strong focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-brand">
                {challenge.title}
              </Link>
            </h3>
            <p className="mt-3 mb-5 leading-relaxed text-ink-2">{challenge.summary}</p>
            <div className="mt-auto flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold text-ink-2">
              <span className="inline-flex items-center gap-1.5"><UsersRound aria-hidden className="size-4 text-brand-strong" /> {challenge.teamSize}</span>
              <span className="inline-flex items-center gap-1.5"><Clock3 aria-hidden className="size-4 text-brand-strong" /> {challenge.duration}</span>
            </div>
            <p className="mt-3 text-sm font-semibold text-subtle">{challenge.entry}</p>
            {challenge.rewards && <p className="mt-1 text-sm text-ink-2"><strong>Rewards</strong> {challenge.rewards}</p>}
            <div className="mt-5 flex flex-wrap gap-2.5 border-t border-line pt-5">
              <MagicLink href={teamChallengePath(challenge.slug)} variant="accent" aria-label={`Details for ${challenge.title}`}>Details</MagicLink>
              <MagicAnchor href={`${learningFeaturePath(teamChallengePath(challenge.slug), "join")}#join`} variant="accent" aria-label={`Join ${challenge.title}`}>Join challenge</MagicAnchor>
            </div>
            <a href={`${learningFeaturePath(teamChallengePath(challenge.slug), "share")}#share`} aria-label={`Share ${challenge.title}`} className="mt-2 inline-flex min-h-11 items-center self-end px-1 text-sm font-bold text-brand-strong hover:underline">Share challenge</a>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function ChallengesPage() {
  return (
    <div className="container-x pt-5 pb-16 sm:pt-8">
      <LearningNav active="challenges" />
      <LearningHero
        title={<>Team <span className="text-tile-yellow">challenges</span></>}
        description="Take on a MakerBangla engineering brief with your team. Compare entry terms, equipment, rewards, and judging criteria before you join."
        image="/images/banners/workbench.webp"
        primary={{ href: "#team-briefs", label: "Explore challenges" }}
        secondary={{ href: "/learn/competitions", label: "Find competitions" }}
      />
      <section id="team-briefs" aria-labelledby="briefs-title" className="mt-9 scroll-mt-28 sm:mt-12">
        <h2 id="briefs-title" className="text-[clamp(1.65rem,4vw,2.6rem)] leading-tight font-black tracking-[-0.045em] text-ink">Choose your team brief</h2>
        <p className="mt-2 max-w-xl leading-relaxed text-ink-2">Check the team size, entry terms and rewards on each card. MakerBangla can help with equipment and available dates.</p>
        <Suspense fallback={<p role="status" className="mt-6 text-ink-2">Loading challenges…</p>}><PublishedChallengeCards /></Suspense>
      </section>

      <section aria-labelledby="group-title" className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-soft p-5 sm:p-7">
        <div>
          <h2 id="group-title" className="text-xl font-black tracking-tight text-ink">Planning a school or university session?</h2>
          <p className="mt-1 leading-relaxed text-ink-2">Send us your group size, experience level and preferred dates.</p>
        </div>
        <a href={`mailto:${site.email}?subject=MakerBangla%20group%20engineering%20session`} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-bold text-brand-strong hover:border-brand focus-visible:outline-2 focus-visible:outline-brand">
          <Mail aria-hidden className="size-4" /> Email MakerBangla
        </a>
      </section>
    </div>
  );
}
