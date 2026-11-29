import { siFacebook, siInstagram, siWhatsapp } from "simple-icons";
import { site, whatsappLink } from "@/lib/site";

/** Next's dev-tools badge sits in the bottom-left corner during `next dev`; keep the WhatsApp button beside it there. */
const devBadge = process.env.NODE_ENV === "development";

function Glyph({ path, className }: { path: string; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className} fill="currentColor">
      <path d={path} />
    </svg>
  );
}

/**
 * Floating contact: Facebook + Instagram tabs on the left edge (md and up, shown only once their links are set in
 * `site.social`), and a WhatsApp button at the bottom-left on every screen. Brand palette, white glyphs.
 */
export function SocialDock() {
  const tabs = [
    { label: "Facebook", href: site.social.facebook, icon: siFacebook.path },
    { label: "Instagram", href: site.social.instagram, icon: siInstagram.path },
  ].filter((t) => t.href);
  const tab = "group/tab flex h-12 items-center gap-3 overflow-hidden rounded-r-2xl pr-3.5 pl-3 text-white shadow-[0_14px_30px_-14px_rgb(14_31_77/0.7)] transition-[width,background-color] duration-300 ease-out w-12 hover:w-36 focus-visible:w-36 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-strong print:hidden";

  return (
    <>
      {tabs.length > 0 && (
        <nav aria-label="Makerbangla on social media" className="fixed top-1/2 left-0 z-40 hidden -translate-y-1/2 flex-col gap-2 md:flex print:hidden">
          {tabs.map((t, i) => (
            <a key={t.label} href={t.href} target="_blank" rel="noopener noreferrer" aria-label={`${site.name} on ${t.label}`} className={`${tab} ${i === 0 ? "bg-tile-navy hover:bg-brand-strong" : "bg-brand hover:bg-tile-blue"}`}>
              <Glyph path={t.icon} className="size-5 shrink-0" />
              <span className="text-[13px] font-bold whitespace-nowrap opacity-0 transition-opacity duration-200 group-hover/tab:opacity-100 group-focus-visible/tab:opacity-100">{t.label}</span>
            </a>
          ))}
        </nav>
      )}

      <a
        href={whatsappLink(`Hello ${site.name}!`)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Chat with ${site.name} on WhatsApp`}
        className={`group/wa fixed bottom-5 ${devBadge ? "left-[4.25rem]" : "left-5"} z-40 flex h-14 items-center gap-3 rounded-full bg-tile-navy pr-5 pl-4 text-white shadow-[0_18px_36px_-14px_rgb(14_31_77/0.75)] ring-1 ring-white/15 transition-[background-color,translate] duration-300 hover:-translate-y-0.5 hover:bg-brand-strong focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-strong max-sm:size-13 max-sm:justify-center max-sm:p-0 print:hidden`}
      >
        <span aria-hidden className="absolute inset-0 -z-10 rounded-full bg-brand/40 motion-safe:animate-[ping_2.6s_cubic-bezier(0,0,0.2,1)_infinite]" />
        <Glyph path={siWhatsapp.path} className="size-6 shrink-0 text-tile-yellow" />
        <span className="text-[14px] font-bold max-sm:sr-only">WhatsApp</span>
      </a>
    </>
  );
}
