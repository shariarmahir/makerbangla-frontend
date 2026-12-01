import Image from "next/image";
import Link from "next/link";
import { ChevronDown, Mail, MapPin, Phone } from "lucide-react";
import { siFacebook, siInstructables } from "simple-icons";
import { activePromos } from "@/lib/active-promos";
import { categories, departmentNames, departments } from "@/lib/data/catalog";
import { site } from "@/lib/site";
import { bdt } from "@/lib/utils";
import { FooterPromotions, type FooterPromotion } from "./footer-promotions";
import styles from "./footer-motion.module.css";

async function buildYear() {
  "use cache";
  return new Date().getFullYear();
}

const heading = "border-b border-tile-midnight/15 pb-2 text-xs font-black tracking-[0.12em] text-tile-midnight uppercase";
const link = "inline-flex min-h-8 items-center gap-2 rounded-sm text-sm leading-snug font-medium text-ink hover:text-brand-strong hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-strong";
const footerContent = "mx-auto max-w-[90rem] px-[clamp(1.25rem,4vw,5rem)] 2xl:max-w-[1600px] 2xl:px-10";
const learnLinks = [
  { href: "/learn", label: "Learning Hub" },
  { href: "/learn/engineering-lab", label: "CircuitForge" },
  { href: "/learn/recipes", label: "Circuit recipes" },
  { href: "/learn/lab-guides", label: "Lab guides" },
  { href: "/learn/challenges", label: "Team challenges" },
  { href: "/learn/competitions", label: "Competitions" },
  { href: "/blog", label: "Tech insights" },
];
const supportLinks = [
  { href: "/info#how-to-order", label: "How to order" },
  { href: "/info#delivery", label: "Delivery" },
  { href: "/info#payment", label: "Payment" },
  { href: "/info#quotation", label: "Lab quotations" },
  { href: "/track", label: "Track your order" },
  { href: "/policies#returns", label: "Returns & refunds" },
  { href: "/wishlist", label: "Wishlist" },
  { href: "/contact", label: "Contact us" },
];

const storeOffer: FooterPromotion = {
  id: "store-offers",
  words: ["Bench", "Deals"],
  title: "MakerBangla offers",
  description: "Save on components and lab gear.",
  href: "/shop?collection=deals",
  image: "/images/cutouts/digital-oscilloscope.webp",
  action: "Shop offers",
};

const learningPromotions: FooterPromotion[] = [
  { id: "learn", words: ["Learn by", "Building"], title: "Learning Hub", description: "Find your next engineering project.", href: "/learn", image: "/images/cutouts/arduino-starter-kit.webp", action: "Explore the hub" },
  { id: "forge", words: ["Wire it", "Test it"], title: "CircuitForge", description: "Wire and test a virtual breadboard.", href: "/learn/engineering-lab", image: "/images/cutouts/breadboard-830.webp", action: "Open the lab" },
  { id: "recipes", words: ["Follow a", "Recipe"], title: "Circuit recipes", description: "Follow a build or write your own recipe.", href: "/learn/recipes", image: "/images/cutouts/ne555-timer-ic.webp", action: "Find a recipe" },
  { id: "guides", words: ["In the", "Lab"], title: "Lab guides", description: "Find experiments and equipment by department.", href: "/learn/lab-guides", image: "/images/cutouts/digital-multimeter.webp", action: "Find your lab" },
  { id: "challenges", words: ["Team up", "Build it"], title: "Team challenges", description: "Build to a brief set by MakerBangla.", href: "/learn/challenges", image: "/images/cutouts/tt-gear-motor-pair.webp", action: "See challenges" },
  { id: "competitions", words: ["Enter a", "Contest"], title: "Competitions", description: "Find engineering events in Bangladesh and abroad.", href: "/learn/competitions", image: "/images/cutouts/nema17-stepper-motor.webp", action: "Find an event" },
  { id: "cube", words: ["Route the", "Signal"], title: "Circuit Cube", description: "Rotate modules to route a signal.", href: "/learn/engineering-lab/circuit-cube", image: "/images/cutouts/ttl-74xx-ic-kit.webp", action: "Play the puzzle" },
  { id: "studio", words: ["Make a", "Circuit"], title: "Create your own circuit", description: "Start a custom build in CircuitForge.", href: "/learn/engineering-lab/create", image: "/images/cutouts/jumper-wire-set.webp", action: "Create a circuit" },
  { id: "create-recipe", words: ["Plan a", "Project"], title: "Create a circuit recipe", description: "Save a parts list and build steps for your project.", href: "/learn/recipes/create", image: "/images/cutouts/resistor-kit.webp", action: "Create a recipe" },
  { id: "insights", words: ["Tech", "Insights"], title: "Tech insights", description: "Read about the tools behind your next build.", href: "/blog", image: "/images/cutouts/esp32-devkit-v1.webp", action: "Read articles" },
];

function Glyph({ path }: { path: string }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 shrink-0 fill-brand-strong"><path d={path} /></svg>;
}

function FooterLinks({ links }: { links: { href: string; label: string }[] }) {
  return <ul>{links.map(({ href, label }) => <li key={href}><Link href={href} className={link}>{label}</Link></li>)}</ul>;
}

export async function SiteFooter() {
  const [year, promos] = await Promise.all([buildYear(), activePromos()]);
  const offers: FooterPromotion[] = promos.map((promo) => ({
    id: `promo-${promo.id}`,
    words: promo.words,
    label: promo.label,
    title: promo.title,
    description: promo.text,
    price: bdt(promo.price),
    oldPrice: promo.oldPrice ? bdt(promo.oldPrice) : undefined,
    href: promo.href,
    image: promo.image,
    action: "Shop now",
  }));
  const lead = offers.find(({ href }) => href === "/products/raspberry-pi-4") ?? offers[0];
  const slides = [
    lead ?? storeOffer,
    ...learningPromotions.slice(0, 2),
    ...(lead ? [storeOffer] : []),
    ...offers.filter((offer) => offer !== lead),
    ...learningPromotions.slice(2),
  ];

  return (
    <footer id="contact" className="mt-auto bg-soft pt-3 text-ink sm:pt-5 print:hidden">
      <FooterPromotions slides={slides} />

      <div className="-mt-12 w-full border-t border-ink/10 bg-tile-yellow pt-18 sm:-mt-16 sm:pt-23">
        <div className={`${footerContent} grid grid-cols-2 gap-x-5 gap-y-8 pb-8 sm:pb-10 md:grid-cols-4 md:gap-x-6 lg:grid-cols-[1.25fr_.95fr_.95fr_.9fr_1.25fr] lg:gap-x-8 lg:pb-12`}>
          <div className="col-span-2 min-w-0 md:col-span-4 lg:col-span-1">
            <Link href="/" aria-label={`${site.name} home`} className="inline-flex max-w-full rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tile-midnight">
              <Image src="/brand/logo.png" alt={site.name} width={416} height={144} sizes="168px" className="h-auto w-42 max-w-full object-contain [filter:drop-shadow(0_1px_0_var(--color-tile-midnight))_drop-shadow(1px_0_0_var(--color-tile-midnight))]" />
            </Link>
            <p className="mt-3 max-w-[33ch] text-sm leading-relaxed text-ink">Electronic components, project kits, and lab equipment for students and makers in Bangladesh.</p>
          </div>

          <nav aria-label="Footer shop" className="min-w-0">
            <h2 className={heading}>Shop</h2>
            <div className="mt-3">
              <FooterLinks links={[
                ...categories.slice(0, 7).map(({ slug, name }) => ({ href: `/shop?category=${slug}`, label: name })),
                { href: "/brands", label: "Brands" },
              ]} />
              <details className="group/departments">
                <summary className={`${link} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>Departments <ChevronDown aria-hidden="true" className="size-3.5 group-open/departments:rotate-180" /></summary>
                <div className="border-l border-ink/25 pl-2"><FooterLinks links={departments.map((department) => ({ href: `/shop?department=${department}`, label: departmentNames[department] }))} /></div>
              </details>
            </div>
          </nav>

          <nav aria-label="Footer learning" className="min-w-0">
            <h2 className={heading}>Learn</h2>
            <div className="mt-3"><FooterLinks links={learnLinks} /></div>
          </nav>

          <nav aria-label="Footer support" className="min-w-0">
            <h2 className={heading}>Support</h2>
            <div className="mt-3"><FooterLinks links={supportLinks} /></div>
          </nav>

          <div className="min-w-0">
            <h2 className={heading}>Contact</h2>
            <address className="mt-3 grid justify-items-start gap-0.5 text-sm text-ink not-italic">
              <a href={`tel:${site.phoneIntl}`} className={link}><Phone aria-hidden="true" className="size-4 shrink-0 text-brand-strong" /> {site.phone}</a>
              <a href={`mailto:${site.email}`} className={`${link} max-w-full`}><Mail aria-hidden="true" className="size-4 shrink-0 text-brand-strong" /> <span className="min-w-0 wrap-anywhere">{site.email}</span></a>
              <p className="flex items-start gap-2 pt-1 leading-relaxed"><MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand-strong" /> {site.address.street}, {site.address.city}</p>
              <a href={site.social.facebook} target="_blank" rel="noopener noreferrer" className={`${link} pt-1`}><Glyph path={siFacebook.path} /> Facebook</a>
              <a href={site.projects} target="_blank" rel="noopener noreferrer" className={link}><Glyph path={siInstructables.path} /> Our projects on Instructables</a>
            </address>
          </div>
        </div>

        <div className="border-t border-ink/15 bg-tile-butter">
          <div className={`${footerContent} flex flex-wrap items-center justify-between gap-x-5 gap-y-2 py-4 text-xs leading-relaxed text-ink`}>
            <p>
              © {year} {site.name}. All rights reserved.{" "}
              <span className="whitespace-nowrap">
                build by{" "}<strong className={styles.wordmark}>{site.builder.slice(0, -1)}<span>{site.builder.at(-1)}</span></strong>.
              </span>
            </p>
            <nav aria-label="Footer legal" className="flex flex-wrap gap-x-3 sm:gap-x-4">
              <Link href="/policies#privacy" className={`${link} text-xs`}>Privacy Policy</Link>
              <Link href="/policies#terms" className={`${link} text-xs`}>Terms &amp; Conditions</Link>
              <Link href="/policies" className={`${link} text-xs`}>All policies</Link>
              <a href="/sitemap.xml" className={`${link} text-xs`}>Sitemap</a>
              <Link href="/account/team" className={`${link} text-xs`}>Team login</Link>
            </nav>
          </div>
        </div>
      </div>
    </footer>
  );
}
