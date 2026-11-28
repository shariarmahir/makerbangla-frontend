import { notFound, permanentRedirect } from "next/navigation";
import { competitions, competitionPath } from "@/lib/challenges/catalog";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return competitions.map(({ slug }) => ({ slug }));
}

export default async function LegacyCompetitionPage({ params }: Props) {
  const { slug } = await params;
  const competition = competitions.find((item) => item.slug === slug);
  if (!competition) notFound();
  permanentRedirect(competitionPath(competition.slug));
}
