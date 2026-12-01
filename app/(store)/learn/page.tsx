import type { Metadata } from "next";
import { HubOverview } from "@/components/learn/hub-overview";
import { LearningNav } from "@/components/learn/navigation";

const title = "MakerBangla Learning Hub";
const description = "Play CircuitForge, follow circuit recipes, find lab equipment by department and discover engineering challenges and competitions.";

export const metadata: Metadata = {
  title: "Learning Hub",
  description,
  alternates: { canonical: "/learn" },
  openGraph: { title, description, url: "/learn" },
};

export default function LearnPage() {
  return (
    <div className="container-x pt-5 pb-16 sm:pt-8 sm:pb-24">
      <LearningNav active="overview" />
      <HubOverview />
    </div>
  );
}
