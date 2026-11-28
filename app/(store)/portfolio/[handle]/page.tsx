import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { PortfolioView } from "@/components/account/portfolio-view";
import { getPublicPortfolio } from "@/lib/account/portfolio-service";

export const metadata: Metadata = { title: "Engineering portfolio", robots: { index: false, follow: false } };

type Props = { params: Promise<{ handle: string }> };

async function PublicPortfolioContent({ params }: Props) {
  await connection();
  const portfolio = await getPublicPortfolio((await params).handle);
  if (!portfolio) notFound();
  const { name, path, discipline } = portfolio;
  return <PortfolioView member={{ name, path, discipline }} portfolio={portfolio} />;
}

export default function PublicPortfolioPage({ params }: Props) {
  return <Suspense fallback={<p role="status" className="container-x py-10 text-sm font-semibold text-subtle">Opening portfolio…</p>}><PublicPortfolioContent params={params} /></Suspense>;
}
