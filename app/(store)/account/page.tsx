import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { AccountLoading, MemberPortal } from "@/components/account/member-portal";
import { MemberContinue } from "@/components/account/member-form";
import { PortfolioView } from "@/components/account/portfolio-view";
import { memberSignOut } from "@/lib/account/actions";
import type { PortfolioEvent } from "@/lib/account/portfolio";
import { learningDestination, type AccountSearchParams } from "@/lib/account/profile";
import { getPortfolio } from "@/lib/account/portfolio-service";
import { getMember } from "@/lib/account/service";
import { competitions } from "@/lib/challenges/catalog";
import { listPublishedChallenges } from "@/lib/challenges/published";

export const metadata: Metadata = {
  title: "Sign in to MakerBangla",
  description: "Sign in to your MakerBangla engineering account.",
  alternates: { canonical: "/account" },
  robots: { index: false, follow: true },
};

async function AccountContent({ searchParams }: { searchParams: AccountSearchParams }) {
  await connection();
  const [member, query] = await Promise.all([getMember(), searchParams]);
  const next = learningDestination(query.next);
  if (!member) return <MemberPortal next={next} />;
  if (next) return <MemberContinue next={next} />;
  const [portfolio, challenges] = await Promise.all([getPortfolio(), listPublishedChallenges()]);
  if (!portfolio) return <div className="container-x grid gap-4 py-12"><h1 className="text-3xl font-black">Engineering portfolio</h1><p role="alert">Your portfolio is temporarily unavailable. Refresh to try again.</p><form action={memberSignOut}><button className="font-bold text-brand-strong underline">Sign out</button></form></div>;
  const events: PortfolioEvent[] = [
    ...challenges.map(({ slug, title }) => ({ kind: "challenge" as const, id: slug, title })),
    ...competitions.map(({ slug, title }) => ({ kind: "competition" as const, id: slug, title })),
  ];
  return <PortfolioView member={member} portfolio={portfolio} owner={{ email: member.email, events }} />;
}

export default function AccountPage({ searchParams }: { searchParams: AccountSearchParams }) {
  return <Suspense fallback={<AccountLoading />}><AccountContent searchParams={searchParams} /></Suspense>;
}
