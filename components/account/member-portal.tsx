import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, ShieldCheck } from "lucide-react";
import { hasBackend } from "@/lib/backend";
import { MemberAccessTabs, MemberForm } from "./member-form";

export function MemberPortal({ create = false, next }: { create?: boolean; next?: string }) {
  return (
    <div className="container-x py-7 sm:py-12 lg:py-16">
      <div className="mx-auto grid max-w-6xl overflow-hidden rounded-[30px] border border-line bg-white shadow-[0_28px_60px_-44px_rgb(13_25_51/0.6)] md:grid-cols-[0.92fr_1.15fr]">
        <aside className="relative isolate order-last flex min-h-72 flex-col justify-end overflow-hidden bg-ink px-6 py-8 text-white sm:p-9 md:order-first md:p-8 lg:p-10">
          <Image src="/images/learning/circuit-forge.webp" alt="" fill loading="eager" sizes="(min-width: 1152px) 510px, (min-width: 768px) 44vw, 100vw" className="-z-20 object-cover object-[60%_center]" />
          <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-[#0b1630] via-[#0b1630]/80 to-[#0b1630]/10" />
          <p className="max-w-[15ch] text-3xl leading-tight font-black tracking-tight sm:text-4xl">From lab practice to your next build</p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-blue-50/90 sm:text-base">Practise circuits, prepare for lab sessions, and find the parts for hands-on projects.</p>
          {!next && <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 border-t border-white/20 pt-3">
            <Link href="/learn/engineering-lab" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-tile-yellow hover:underline">Explore CircuitForge <ArrowUpRight aria-hidden className="size-4" /></Link>
            <Link href="/learn/lab-guides" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-white hover:underline">Browse lab guides <ArrowUpRight aria-hidden className="size-4" /></Link>
          </div>}
        </aside>
        <section className="min-w-0 p-5 sm:p-8 lg:p-11">
          <MemberAccessTabs create={create} next={next} />
          <h1 className="text-[clamp(1.9rem,4vw,3.2rem)] leading-tight font-black tracking-tight text-ink">{create ? "Create your account" : "Sign in to MakerBangla"}</h1>
          <p className="mt-2 mb-6 text-sm leading-relaxed text-ink-2 sm:text-base">{next
            ? create ? "Create your profile to use this Learning Hub feature." : "Sign in or create an account to use this Learning Hub feature."
            : create ? "Set up a MakerBangla profile for your studies, lab work, or engineering projects." : "Access your profile and get back to the Learning Hub or the shop."}</p>
          {!hasBackend() && process.env.NODE_ENV === "production" && (
            <Link href="/account/team" className="mb-5 flex items-center gap-3 rounded-2xl bg-tile-sky/45 p-3.5 text-sm font-semibold text-tile-navy ring-1 ring-tile-sky hover:bg-tile-sky/70">
              <ShieldCheck aria-hidden className="size-5 shrink-0" />
              <span className="flex-1">Customer accounts open soon. <b>Shop owner or team member?</b> Use Team login.</span>
              <ArrowRight aria-hidden className="size-4 shrink-0" />
            </Link>
          )}
          <MemberForm create={create} next={next} />
          <div className="mt-6 flex flex-wrap justify-between gap-x-4 gap-y-2 border-t border-line pt-4 text-sm font-bold text-brand-strong">
            <Link href={create ? "/contact" : "/account/recover"} className="hover:underline">{create ? "Account help" : "Forgot password?"}</Link>
            <Link href="/account/team" className="hover:underline">MakerBangla team sign-in</Link>
          </div>
        </section>
      </div>
    </div>
  );
}

export function AccountLoading() {
  return <div className="container-x py-12"><p role="status" className="text-sm font-semibold text-subtle">Opening your account…</p></div>;
}
