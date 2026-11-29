import { Caveat, Instrument_Serif } from "next/font/google";
import { ArrowRight, ArrowUpRight, Mail, MessageSquare, Phone } from "lucide-react";
import { MagicAnchor, MagicLink } from "@/components/ui/magic-button";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

/* Only this section uses them, so they load with it (self-hosted by next/font; no preload). */
const hand = Caveat({ subsets: ["latin"], weight: ["600"], display: "swap", preload: false });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: "italic", display: "swap", preload: false });

/** Hand-drawn arrow; `flip` mirrors it so it points down-left. */
function Scribble({ flip, className }: { flip?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 80 56" fill="none" aria-hidden className={cn("contact-scribble h-10 w-14 sm:h-12 sm:w-[4.5rem]", flip && "-scale-x-100", className)}>
      <path d="M6 6c4 22 20 38 54 40" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" pathLength={1} />
      <path d="M50 37l11 9-13 5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" pathLength={1} />
    </svg>
  );
}

const options = [
  { kind: "link", href: "/contact", label: "Send a message", icon: MessageSquare, variant: "accent", rainbow: true },
  { kind: "anchor", href: `mailto:${site.email}`, label: site.email, short: "Email us", icon: Mail, variant: "light", rainbow: false },
  { kind: "anchor", href: `tel:${site.phoneIntl}`, label: `Call ${site.phone}`, icon: Phone, variant: "light", rainbow: false },
] as const;

export function ContactCta() {
  return (
    <section data-ruler-label="Contact" aria-labelledby="contact-cta-title" className="section-y bg-soft/60">
      <div className="container-x">
        <div className="reveal grid grid-cols-[minmax(0,1fr)] overflow-hidden rounded-[32px] shadow-[0_40px_80px_-50px_rgb(14_31_77/0.8)] ring-1 ring-line/70 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
          {/* The note: IN — start now; OUT — waiting for the perfect moment */}
          <figure className="relative flex flex-col justify-center bg-[color-mix(in_oklab,var(--color-tile-butter)_30%,white)] px-6 py-10 text-ink sm:px-12 sm:py-14 lg:px-14">
            <span aria-hidden className="absolute inset-0 bg-[radial-gradient(rgb(14_31_77/0.05)_1px,transparent_1px)] bg-[size:18px_18px]" />
            <div className="relative mx-auto w-full max-w-[30rem] text-[clamp(1.75rem,3.3vw,2.85rem)] leading-[1.08] font-extrabold tracking-[-0.035em]">
              <div className={cn("flex items-end gap-1 text-brand", hand.className)}>
                <span className="-rotate-6 text-[clamp(1.4rem,2.4vw,1.9rem)] leading-none font-semibold tracking-normal">IN</span>
                <Scribble className="-mb-3 translate-y-2" />
              </div>
              <p className="text-center">
                <mark className="contact-mark [--hl:var(--color-tile-sky)]">Starting</mark> now,
                <br />
                learning <em className={cn("font-normal tracking-normal", serif.className)}>as</em> <mark className="contact-mark [--hl:var(--color-tile-yellow)]">you go.</mark>
              </p>

              <div className={cn("mt-6 flex items-end justify-end gap-1 text-tile-navy/70 sm:mt-8", hand.className)}>
                <Scribble flip className="-mb-1 rotate-[-12deg]" />
                <span className="rotate-6 text-[clamp(1.4rem,2.4vw,1.9rem)] leading-none font-semibold tracking-normal">OUT</span>
              </div>
              <p className="text-center text-ink/45">
                <mark className="contact-mark [--hl:var(--color-line)]">Waiting</mark> for <em className={cn("font-normal tracking-normal", serif.className)}>the</em> perfect
                <br />
                moment <mark className="contact-mark [--hl:var(--color-line)]">to start.</mark>
              </p>
              <figcaption className={cn("mt-3 text-right text-[clamp(1.15rem,1.8vw,1.45rem)] leading-none font-semibold tracking-normal text-tile-navy/70", hand.className)}>
                <span className="inline-block -rotate-3">(it never comes, lol)</span>
              </figcaption>
            </div>
          </figure>

          {/* Three ways to reach us */}
          <div className="relative isolate flex flex-col justify-center gap-7 overflow-hidden bg-[linear-gradient(160deg,color-mix(in_srgb,var(--color-tile-blue)_38%,var(--color-tile-navy))_0%,var(--color-tile-navy)_45%,var(--color-tile-midnight)_100%)] px-6 py-10 text-white sm:px-10 sm:py-12 xl:px-11">
            {/* Soft light from the top-right, fine rings, a warm glow low down and a hairline inner edge */}
            <span aria-hidden className="absolute -top-28 -right-24 -z-10 size-80 rounded-full bg-tile-blue/45 blur-3xl" />
            <span aria-hidden className="absolute inset-0 -z-10 bg-[repeating-radial-gradient(circle_at_100%_0%,rgb(255_255_255/0.06)_0_1px,transparent_1px_34px)] [mask-image:radial-gradient(circle_at_100%_0%,black,transparent_70%)]" />
            <span aria-hidden className="absolute -bottom-28 -left-16 -z-10 size-64 rounded-full bg-tile-yellow/12 blur-3xl" />
            <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-white/10 ring-inset" />
            <div>
              <h2 id="contact-cta-title" className="text-[clamp(1.7rem,2.5vw,2.25rem)] leading-[1.05] font-black tracking-tight text-balance">
                Need parts for your <span className="text-tile-yellow">lab or project?</span>
              </h2>
              <p className="mt-3 max-w-[36ch] text-[15px] leading-relaxed text-white/75">Start now — send us your parts list and we&apos;ll match every part.</p>
            </div>

            <ul className="grid grid-cols-[minmax(0,1fr)] gap-3.5">
              {options.map((o) => {
                const { kind, href, label, icon: Icon, variant, rainbow } = o;
                const short = "short" in o ? o.short : label;
                const face = (
                  <>
                    <span className="flex min-w-0 items-center gap-3">
                      <Icon className="size-5 shrink-0" />
                      <span className="truncate"><span className="sm:hidden lg:inline xl:hidden">{short}</span><span className="hidden sm:inline lg:hidden xl:inline">{label}</span></span>
                    </span>
                    {kind === "link" ? <ArrowRight className="size-5 shrink-0" /> : <ArrowUpRight className="size-5 shrink-0" />}
                  </>
                );
                const shared = { variant, rainbow, size: "lg", className: "block w-full", faceClassName: "w-full gap-4" } as const;
                return (
                  <li key={label}>
                    {kind === "link" ? <MagicLink href={href} {...shared}>{face}</MagicLink> : <MagicAnchor href={href} {...shared}>{face}</MagicAnchor>}
                  </li>
                );
              })}
            </ul>

            <p className="border-t border-white/12 pt-5 text-[13px] font-semibold text-white/60">
              {site.address.street}, {site.address.city} · cash on delivery or pay at pickup
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
