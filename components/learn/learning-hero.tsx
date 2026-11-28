import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { MagicLink } from "@/components/ui/magic-button";

type Action = { href: string; label: string };
type Props = { title: ReactNode; description: string; image: string; primary: Action; secondary?: Action };

export function LearningHero({ title, description, image, primary, secondary }: Props) {
  return (
    <header className="grid overflow-hidden rounded-[28px] border border-white/10 bg-[#0d1933] text-white shadow-[0_24px_54px_-34px_rgb(13_25_51/0.75)] md:grid-cols-[1.1fr_1fr] lg:rounded-[34px]">
      <div className="relative z-10 self-center p-6 sm:p-9 lg:p-12">
        <h1 className="max-w-[17ch] text-[clamp(2.35rem,5.35vw,4.65rem)] leading-[1.02] font-black tracking-[-0.055em] text-balance">{title}</h1>
        <p className="mt-4 max-w-[46ch] text-base leading-relaxed text-blue-50/85 sm:text-lg">{description}</p>
        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
          <MagicLink href={primary.href} variant="accent">{primary.label}</MagicLink>
          {secondary && <Link href={secondary.href} className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-bold text-white hover:text-tile-yellow focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tile-yellow">{secondary.label}<ArrowRight aria-hidden className="size-4" /></Link>}
        </div>
      </div>
      <div aria-hidden className="relative min-h-40 overflow-hidden border-t border-white/10 bg-tile-midnight sm:min-h-52 md:min-h-[22rem] md:border-t-0 md:border-l">
        <Image src={image} alt="" fill loading="eager" sizes="(min-width: 1320px) 610px, (min-width: 768px) 48vw, 100vw" className="object-cover" />
        <div className="absolute inset-0 bg-linear-to-b from-[#0d1933]/30 to-transparent md:bg-linear-to-r md:from-[#0d1933]/35" />
      </div>
    </header>
  );
}
