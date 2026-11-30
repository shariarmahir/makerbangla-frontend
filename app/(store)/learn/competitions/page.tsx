import type { Metadata } from "next";
import { LearningHero } from "@/components/learn/learning-hero";
import { LearningNav } from "@/components/learn/navigation";
import { CompetitionDirectory } from "@/components/learn/challenges/competition-directory";
import { competitions } from "@/lib/challenges/catalog";

const title = "Competitions and events";
const description = "Find engineering olympiads, robotics contests, hackathons and university design events in Bangladesh and worldwide.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/learn/competitions" },
  openGraph: { title, description, url: "/learn/competitions" },
};

export default function CompetitionsPage() {
  return (
    <div className="container-x pt-5 pb-16 sm:pt-8">
      <LearningNav active="competitions" />
      <LearningHero
        title={<>Competitions <span className="text-tile-yellow">and events</span></>}
        description="Find robotics contests, engineering olympiads, and design events. Compare deadlines, eligibility, and fees before you apply with the organizer."
        image="/images/banners/robotics-lab.webp"
        primary={{ href: "#competitions", label: "Browse events" }}
        secondary={{ href: "/learn/challenges", label: "Explore Makerbangla challenges" }}
      />
      <CompetitionDirectory items={competitions} />
    </div>
  );
}
