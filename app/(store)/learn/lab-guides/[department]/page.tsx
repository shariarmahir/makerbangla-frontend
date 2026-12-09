import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FlaskConical, ShoppingBag } from "lucide-react";
import { LearningBreadcrumb, LearningNav } from "@/components/learn/navigation";
import { AddAllToCart } from "@/components/product/product-actions";
import { ProductVisual } from "@/components/product/product-visual";
import { MagicLink } from "@/components/ui/magic-button";
import { toRef } from "@/lib/catalog";
import { productLookup } from "@/lib/backend";
import { labGuides } from "@/lib/data/learning";
import { departmentVisuals, getDepartmentGuide, labGuidePath } from "@/lib/learning-hub/content";
import { tones } from "@/lib/tones";
import { cn } from "@/lib/utils";

type Props = { params: Promise<{ department: string }> };

export function generateStaticParams() {
  return labGuides.map(({ department }) => ({ department: department.toLowerCase() }));
}

async function resolveGuide(params: Props["params"]) {
  const guide = getDepartmentGuide((await params).department);
  if (!guide) notFound();
  return guide;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { department, title } = await resolveGuide(params);
  const url = labGuidePath(department);
  const description = `Explore lab experiments, instruments and equipment for ${title} students.`;
  return { title: `${title} lab guide`, description, alternates: { canonical: url }, openGraph: { title: `${title} lab guide`, description, url } };
}

function courseAnchor(course: string) {
  return course.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

async function GuideDetails({ params }: Props) {
  const { department, title, labs } = await resolveGuide(params);
  const getProduct = await productLookup();
  const { product, tone, focus } = departmentVisuals[department];
  return (
    <>
      <LearningBreadcrumb trail={[{ title: "Lab guides", href: "/learn/lab-guides" }, { title }]} />
      <header className="grid overflow-hidden rounded-[26px] border border-line bg-soft md:grid-cols-[1.35fr_1fr]">
        <div className="self-center p-5 sm:p-8 lg:p-10">
          <h1 className="max-w-3xl text-[clamp(2.1rem,4.6vw,4.2rem)] leading-[1.06] font-black tracking-[-0.055em] text-ink text-balance">{title}</h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-2 sm:text-lg">{focus}</p>
          <div className="mt-5 flex flex-wrap items-start gap-3">
            <Link href={`/shop?department=${department}`} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-tile-midnight px-4 text-sm font-bold text-white hover:bg-brand-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-strong"><ShoppingBag aria-hidden className="size-4" /> Shop department equipment</Link>
          </div>
        </div>
        <div className={cn("relative isolate min-h-44 md:min-h-full", tones[tone].bg)}>
          <span aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgb(255_255_255/0.5),transparent_68%)]" />
          <ProductVisual slug={product} alt="" sizes="(min-width:768px) 45vw, 100vw" inset="p-[7%]" />
        </div>
      </header>
      <div className="mt-8 grid items-start gap-5 lg:grid-cols-[240px_minmax(0,1fr)] xl:gap-8">
        <nav aria-label="Lab courses" className="rounded-2xl border border-line bg-soft p-4 lg:sticky lg:top-40">
          <h2 className="font-black text-ink">Lab courses</h2>
          <ul className="mt-2 flex flex-wrap gap-1 lg:grid">
            {labs.map(({ course }) => (
              <li key={course}>
                <a href={`#${courseAnchor(course)}`} className="inline-flex min-h-11 items-center rounded-lg px-2.5 py-1.5 text-sm font-bold text-brand-strong hover:bg-white hover:underline focus-visible:outline-2 focus-visible:outline-brand-strong">{course}</a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="grid gap-5">
          {labs.map(({ course, experiments, kit }) => {
            const anchor = courseAnchor(course);
            const practice = new URLSearchParams({ department, course });
            const products = kit.map(getProduct).filter((item) => item !== undefined);
            return (
              <section key={course} id={anchor} aria-labelledby={`${anchor}-title`} className="scroll-mt-5 min-w-0 rounded-[22px] border border-line p-5 sm:p-7">
                <div className="flex items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-tile-sky/60 text-brand-strong"><FlaskConical aria-hidden className="size-5" /></span>
                  <div>
                    <h2 id={`${anchor}-title`} className="text-xl leading-tight font-black tracking-tight text-ink sm:text-2xl">{course}</h2>
                    <p className="mt-2 leading-relaxed text-ink-2">{experiments}</p>
                  </div>
                </div>
                <MagicLink href={`/learn/recipes/create?${practice}`} variant="accent" className="mt-5">Practise lab</MagicLink>
                {products.length > 0 && (
                  <>
                    <h3 className="mt-5 text-sm font-black text-ink">Equipment for this lab</h3>
                    <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                      {products.map((item) => (
                        <li key={item.slug}>
                          <Link href={`/products/${item.slug}`} className="flex min-h-14 items-center gap-3 rounded-xl border border-line bg-soft/40 p-1.5 pr-3 text-sm font-semibold text-ink hover:border-brand hover:text-brand-strong focus-visible:outline-2 focus-visible:outline-brand-strong">
                            <span className="relative size-10 shrink-0 rounded-lg bg-white">
                              <ProductVisual slug={item.slug} alt="" sizes="40px" inset="p-[5%]" />
                            </span>
                            {item.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <AddAllToCart products={products.map(toRef)} label={`Add ${products.length} items to cart`} className="mt-4" />
                  </>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </>
  );
}

export default function DepartmentGuide({ params }: Props) {
  return (
    <div className="container-x pt-5 pb-16 sm:pt-8">
      <LearningNav active="guides" />
      <Suspense fallback={<div aria-hidden className="min-h-64 rounded-[26px] bg-soft" />}>
        <GuideDetails params={params} />
      </Suspense>
    </div>
  );
}
