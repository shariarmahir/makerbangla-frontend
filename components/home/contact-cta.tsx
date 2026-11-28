import { ArrowUpRight, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { MagicAnchor, MagicLink } from "@/components/ui/magic-button";
import { site, whatsappLink } from "@/lib/site";

const address = `${site.address.street}, ${site.address.city}`;

const steps = [
  { title: "Share your list", text: "A lab sheet, a BOM or just a photo — by call, WhatsApp or message." },
  { title: "We match & quote", text: "Exact parts from the catalogue, and one quote for a club or a whole batch." },
  { title: "Pickup or delivery", text: `Delivered in Dhaka, couriered to any district, or ready at ${site.address.street}.` },
];

const channels = [
  { icon: Phone, label: "Call us", value: site.phone, href: `tel:${site.phoneIntl}`, tile: "bg-tile-yellow text-tile-navy" },
  { icon: MessageCircle, label: "WhatsApp", value: "Send your parts list", href: whatsappLink("Hi Makerbangla, I need parts for my lab/project:"), tile: "bg-tile-blue text-white", external: true },
  { icon: Mail, label: "Email", value: site.email, href: `mailto:${site.email}`, tile: "bg-white text-tile-navy" },
  { icon: MapPin, label: "Visit the store", value: address, href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${address}, Bangladesh`)}`, tile: "bg-tile-sky text-tile-navy", external: true },
];

export function ContactCta() {
  return (
    <section data-ruler-label="Contact" aria-labelledby="contact-cta-title" className="bg-soft py-12 sm:py-16">
      <div className="container-x">
        <div className="reveal relative isolate grid grid-cols-[minmax(0,1fr)] gap-10 overflow-hidden rounded-[32px] bg-[radial-gradient(ellipse_at_85%_0%,color-mix(in_srgb,var(--color-tile-blue)_70%,var(--color-tile-navy))_0%,var(--color-tile-navy)_45%,var(--color-tile-midnight)_100%)] p-6 text-white shadow-[0_40px_80px_-50px_rgb(14_31_77/0.9)] sm:p-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-center lg:gap-14 lg:p-14">
          {/* Atmosphere: blueprint grid fading out, two soft glows */}
          <span aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgb(255_255_255/0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.06)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_30%_40%,black,transparent_75%)]" />
          <span aria-hidden className="absolute -bottom-40 -left-24 -z-10 size-[26rem] rounded-full bg-tile-yellow/12 blur-3xl" />
          <span aria-hidden className="absolute -top-32 right-[10%] -z-10 size-[22rem] rounded-full bg-tile-blue/35 blur-3xl" />

          <div>
            <h2 id="contact-cta-title" className="max-w-[17ch] text-[clamp(1.9rem,3.6vw,3.2rem)] leading-[1.02] font-black tracking-tight">
              Need parts for your <span className="text-tile-yellow">lab or project?</span>
            </h2>
            <p className="mt-4 max-w-[48ch] text-[15px] leading-relaxed text-white/80 sm:text-[16px]">
              Send us your lab sheet or parts list. We match every part, quote kits for your whole batch, and deliver — or keep it ready for pickup.
            </p>

            {/* How it works */}
            <ol className="mt-8 grid gap-4 sm:grid-cols-3 sm:gap-3">
              {steps.map((s, i) => (
                <li key={s.title} className="relative rounded-[18px] bg-white/[0.07] p-4 ring-1 ring-white/12 backdrop-blur-sm">
                  <span className="grid size-8 place-items-center rounded-full bg-tile-yellow text-[13px] font-black text-tile-navy tabular-nums">{i + 1}</span>
                  <b className="mt-3 block text-[15px] font-extrabold">{s.title}</b>
                  <span className="mt-1 block text-[13px] leading-snug text-white/70">{s.text}</span>
                </li>
              ))}
            </ol>

            <div className="mt-8 flex flex-wrap gap-3">
              <MagicAnchor href={`tel:${site.phoneIntl}`} variant="accent" size="lg" rainbow>
                <Phone className="size-4" /> Call {site.phone}
              </MagicAnchor>
              <MagicLink href="/contact" variant="light" size="lg">
                <Mail className="size-4" /> Send a message
              </MagicLink>
            </div>
          </div>

          {/* Contact card: every way to reach the store */}
          <div className="rounded-[26px] bg-white/[0.08] p-2 ring-1 ring-white/15 backdrop-blur-md">
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-1">
              {channels.map(({ icon: Icon, label, value, href, tile, external }) => (
                <li key={label}>
                  <a
                    href={href}
                    {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="group/ch flex items-center gap-4 rounded-[20px] p-3 transition-colors hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-2 focus-visible:outline-tile-yellow sm:p-4"
                  >
                    <span className={`grid size-12 shrink-0 place-items-center rounded-2xl shadow-[0_10px_20px_-10px_rgb(0_0_0/0.6)] ${tile}`}>
                      <Icon className="size-5" strokeWidth={2.2} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12px] font-bold text-white/60">{label}</span>
                      <span className="block truncate text-[15px] font-extrabold sm:text-[16px]">{value}</span>
                    </span>
                    <ArrowUpRight aria-hidden className="size-5 shrink-0 text-white/50 transition-[rotate,color] duration-300 group-hover/ch:rotate-45 group-hover/ch:text-tile-yellow" />
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-1 rounded-[20px] bg-tile-yellow/12 px-4 py-3 text-[13px] font-semibold text-tile-yellow">
              Cash on delivery or pay at pickup · quotations for clubs and departments
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
