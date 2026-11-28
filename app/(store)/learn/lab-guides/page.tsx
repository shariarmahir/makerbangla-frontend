import type { Metadata } from "next";
import Link from "next/link";
import { LearningHero } from "@/components/learn/learning-hero";
import { LearningNav } from "@/components/learn/navigation";
import { ProductVisual } from "@/components/product/product-visual";
import { labGuides } from "@/lib/data/learning";
import { departmentVisuals, labGuidePath } from "@/lib/learning-hub/content";
import { tones } from "@/lib/tones";
import { cn } from "@/lib/utils";

const title = "Lab guides";
const description = "Choose an engineering department and find experiments, instruments and equipment for its lab courses.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/learn/lab-guides" },
  openGraph: { title, description, url: "/learn/lab-guides" },
};

export default function LabGuidesPage() {
  return (
    <div className="container-x pt-5 pb-16 sm:pt-8">
      <LearningNav active="guides" />
      <LearningHero
        title={<>Engineering <span className="text-tile-yellow">lab guides</span></>}
        description="Find the experiments, instruments, and kits for your department. Turn a lab exercise into a practice recipe before class."
        image="/images/banners/lab.webp"
        primary={{ href: "#select-department", label: "Choose your department" }}
        secondary={{ href: "/learn/recipes", label: "Explore circuit recipes" }}
      />

      <section aria-labelledby="select-department" className="mt-9 scroll-mt-36 sm:mt-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="select-department" className="text-[clamp(1.65rem,4vw,2.6rem)] leading-tight font-black tracking-[-0.045em] text-ink">Choose your department</h2>
        </div>
        <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {labGuides.map(({ department, title: departmentName, labs }) => {
            const { product, tone, focus } = departmentVisuals[department];
            return (
              <li key={department}>
                <Link href={labGuidePath(department)} className="group flex h-full flex-col overflow-hidden rounded-[22px] border border-line bg-white shadow-[0_14px_38px_-30px_rgb(14_31_77/0.43)] transition hover:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-strong">
                  <div className={cn("relative isolate aspect-[2.2/1]", tones[tone].bg)}>
                    <span aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgb(255_255_255/0.66),transparent_75%)]" />
                    <ProductVisual slug={product} alt="" sizes="(min-width:1024px) 400px, (min-width:640px) 50vw, 100vw" inset="p-[7%]" className="transition-transform duration-300 motion-safe:group-hover:scale-105" />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="text-xl leading-tight font-black tracking-tight text-ink">{departmentName}</h3>
                    <p className="mt-2 mb-4 text-sm leading-relaxed text-subtle">{focus}</p>
                    <span className="mt-auto text-sm font-bold text-brand-strong group-hover:underline">{labs.length} {labs.length === 1 ? "lab course" : "lab courses"}</span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
