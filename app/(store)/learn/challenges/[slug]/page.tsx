import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Clock3, Mail, UsersRound } from "lucide-react";
import { Suspense } from "react";
import { ProductVisual } from "@/components/product/product-visual";
import { ContactForm } from "@/components/contact/contact-form";
import { LearningBreadcrumb, LearningNav } from "@/components/learn/navigation";
import { ShareLinks } from "@/components/learn/challenges/share-links";
import { MagicAnchor } from "@/components/ui/magic-button";
import { sendChallengeJoin } from "@/app/actions";
import { learningFeaturePath } from "@/lib/account/profile";
import { requireLearningMember } from "@/lib/account/service";
import { productVisual } from "@/lib/catalog";
import { productLookup } from "@/lib/backend";
import { teamChallenges, teamChallengePath } from "@/lib/challenges/catalog";
import { findPublishedChallenge } from "@/lib/challenges/published";
import { site } from "@/lib/site";
import { tones } from "@/lib/tones";
import { cn } from "@/lib/utils";

type Props = PageProps<"/learn/challenges/[slug]">;

export function generateStaticParams() {
  return teamChallenges.map(({ slug }) => ({ slug }));
}

async function resolveChallenge(params: Props["params"]) {
  const { slug } = await params;
  const challenge = await findPublishedChallenge(slug);
  if (!challenge) notFound();
  return challenge;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { title, summary: description, slug, product } = await resolveChallenge(params);
  const url = teamChallengePath(slug);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", siteName: site.name, title, description, url, images: [productVisual(product).src] },
    twitter: { card: "summary_large_image", title, description },
  };
}

async function ChallengeDetails({ params, searchParams }: Props) {
  const challenge = await resolveChallenge(params);
  const path = teamChallengePath(challenge.slug);
  const joinPath = learningFeaturePath(path, "join");
  const feature = (await searchParams).feature;
  const joining = feature === "join";
  const sharing = feature === "share";
  if (joining || sharing) await requireLearningMember(learningFeaturePath(path, feature));
  const getProduct = await productLookup();
  const equipment = challenge.equipment.map(getProduct).filter((product) => product !== undefined);
  const subject = encodeURIComponent(`Team challenge inquiry — ${challenge.title}`);
  const body = encodeURIComponent(
    `Hello MakerBangla,\n\nPlease send the entry information and available dates for ${challenge.title}.\n\nTeam or institution:\nNumber of participants:\nPreferred dates:\nExperience level:\n\nThank you!`,
  );

  return (
    <>
      <LearningBreadcrumb trail={[{ title: "Team challenges", href: "/learn/challenges" }, { title: challenge.title }]} />

      <header className="grid overflow-hidden rounded-[28px] border border-line bg-soft/60 md:grid-cols-[1.35fr_1fr]">
        <div className="p-5 sm:p-9 lg:p-12">
          <p className="text-sm font-bold text-brand-strong">Hosted by MakerBangla · {challenge.track}</p>
          <h1 className="mt-3 text-[clamp(2.1rem,4.3vw,4.35rem)] leading-[1.04] font-black tracking-tight text-balance text-ink">{challenge.title}</h1>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-ink-2">{challenge.summary}</p>
          <ul className="mt-5 flex flex-wrap gap-2 text-sm font-bold text-ink">
            <li className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5"><UsersRound aria-hidden className="size-4 text-brand-strong" /> {challenge.teamSize}</li>
            <li className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5"><Clock3 aria-hidden className="size-4 text-brand-strong" /> {challenge.duration}</li>
          </ul>
          <MagicAnchor href={joining ? "#join" : `${joinPath}#join`} variant="accent" className="mt-6">Join challenge</MagicAnchor>
        </div>
        <div className={cn("relative isolate min-h-48 md:min-h-64", tones[challenge.tone].bg)}>
          <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgb(255_255_255/0.32),transparent_68%)]" />
          <ProductVisual slug={challenge.product} alt="" sizes="(min-width: 768px) 42vw, 90vw" inset="p-6" />
        </div>
      </header>

      <div className="mt-8 grid items-start gap-8 pb-10 lg:grid-cols-[1.7fr_1fr] xl:gap-14">
        <aside aria-labelledby="booking-title" className="grid gap-3 lg:order-2">
          <div className="rounded-2xl border border-line bg-soft p-5 sm:p-6">
            <h2 id="booking-title" className="text-xl leading-tight font-black tracking-tight text-ink">Entry information</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div><dt className="font-bold text-ink">Suitable for</dt><dd className="mt-0.5 text-ink-2">{challenge.audience}</dd></div>
              <div><dt className="font-bold text-ink">Entry</dt><dd className="mt-0.5 text-ink-2">{challenge.entry}</dd></div>
              {challenge.rewards && <div><dt className="font-bold text-ink">Rewards</dt><dd className="mt-0.5 text-ink-2">{challenge.rewards}</dd></div>}
            </dl>
            <p className="mt-4 text-sm leading-relaxed text-ink-2">MakerBangla confirms availability and any fee before booking.</p>
            <MagicAnchor href={joining ? "#join" : `${joinPath}#join`} variant="accent" className="mt-5 w-full">Join challenge</MagicAnchor>
          </div>
        </aside>

        <div className="space-y-9 lg:order-1">
          <section aria-labelledby="challenge-brief">
            <h2 id="challenge-brief" className="text-2xl font-black tracking-tight text-ink">The brief</h2>
            <p className="mt-2 leading-relaxed text-ink-2">{challenge.brief}</p>
          </section>
          <section aria-labelledby="deliverables-title">
            <h2 id="deliverables-title" className="text-2xl font-black tracking-tight text-ink">What to demonstrate</h2>
            <ul className="mt-3 grid gap-2.5 text-ink-2">
              {challenge.deliverables.map((deliverable) => (
                <li key={deliverable} className="flex items-start gap-2.5">
                  <Check aria-hidden className="mt-1 size-4 shrink-0 text-brand-strong" /> {deliverable}
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="rubric-title">
            <h2 id="rubric-title" className="text-2xl font-black tracking-tight text-ink">Scoring rubric</h2>
            <dl className="mt-3 divide-y divide-line rounded-2xl border border-line bg-white">
              {challenge.criteria.map(({ label, weight }) => (
                <div key={label} className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
                  <dt className="text-ink-2">{label}</dt><dd className="font-bold text-brand-strong tabular-nums">{weight}%</dd>
                </div>
              ))}
            </dl>
          </section>
          {Boolean(equipment.length) && (
            <section aria-labelledby="equipment-title">
              <h2 id="equipment-title" className="text-2xl font-black tracking-tight text-ink">Practice equipment</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {equipment.map((item) => (
                  <li key={item.slug}>
                    <Link href={`/products/${item.slug}`} className="inline-flex min-h-11 items-center rounded-lg border border-line bg-white px-3 py-2 text-sm font-semibold text-brand-strong hover:border-brand focus-visible:outline-2 focus-visible:outline-brand">{item.name}</Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
      {sharing && <div id="share" className="scroll-mt-36 rounded-2xl border border-line bg-soft p-5">
        <ShareLinks title={challenge.title} path={path} />
      </div>}
      {joining && <section id="join" aria-labelledby="join-title" className="grid scroll-mt-36 gap-6 rounded-[28px] border border-line bg-white p-5 sm:p-8 lg:grid-cols-[1fr_1.65fr] lg:gap-12">
        <div>
          <h2 id="join-title" className="text-2xl font-black tracking-tight text-ink sm:text-3xl">Join {challenge.title}</h2>
          <p className="mt-3 max-w-sm text-base text-ink-2">Tell MakerBangla who’s on your team and when you’d like to take part. We’ll reply with availability and entry terms.</p>
          <a href={`mailto:${site.email}?subject=${subject}&body=${body}`} className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-brand-strong hover:underline"><Mail aria-hidden className="size-4" /> Email MakerBangla</a>
        </div>
        <ContactForm initialMessage={"Team or institution:\nNumber of participants:\nPreferred dates:\n"} submitLabel="Send join request" submitAction={sendChallengeJoin.bind(null, challenge.slug)} />
      </section>}
    </>
  );
}

export default function ChallengePage({ params, searchParams }: Props) {
  return (
    <div className="container-x pt-5 pb-16 sm:pt-8">
      <LearningNav active="challenges" />
      <Suspense fallback={<div aria-hidden className="h-80 rounded-[28px] bg-soft" />}>
        <ChallengeDetails params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
