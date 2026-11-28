import type { Metadata } from "next";
import { LearningBreadcrumb } from "@/components/learn/navigation";
import { SharedProjectViewer } from "@/components/learn/shared-project";

export const metadata: Metadata = {
  title: "Shared learning project",
  description: "Open a CircuitForge project or circuit recipe shared from Makerbangla.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function SharedProjectPage() {
  return (
    <div className="container-x py-8 sm:py-12">
      <LearningBreadcrumb trail={[{ title: "Shared project" }]} />
      <section className="mx-auto max-w-3xl rounded-3xl border border-line bg-white p-6 text-ink shadow-sm sm:p-10">
        <SharedProjectViewer />
      </section>
    </div>
  );
}
