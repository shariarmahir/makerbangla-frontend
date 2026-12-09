export const site = {
  name: "MakerBangla",
  domain: "makerbangla.com",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://makerbangla.com",
  tagline: "Let's Make a Better World",
  description:
    "Engineering components, lab equipment and project kits for EEE, CSE, Civil, Mechanical and Architecture students in Bangladesh — with circuit recipes and lab guides to learn what you build.",
  owner: "Md. Khairul Alam",
  phone: "01711-991079",
  phoneIntl: "+8801711991079",
  whatsapp: "8801711991079",
  email: "info.makerbangla@gmail.com",
  address: { street: "Adabor 10, Mohammadpur", city: "Dhaka", country: "BD" },
  builder: "MyTriX",
  /** Official page URLs (https://…). While empty, the side-dock tab shows "Coming soon" and links nowhere. */
  social: { facebook: "https://www.facebook.com/makerbangla/" as string, instagram: "" as string },
  /** The owner's electronics builds, hosted in the Learning Hub (never link an outside project site). */
  projects: "/learn/projects",
} as const;

export const mainNav = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/shop" },
  { label: "New Arrivals", href: "/shop?collection=new" },
  { label: "Discount", href: "/shop?collection=deals" },
  { label: "Brands", href: "/brands" },
  { label: "Learning Hub", href: "/learn" },
  { label: "CircuitForge", href: "/learn/engineering-lab" },
  { label: "Circuit Recipes", href: "/learn/recipes" },
  { label: "Team Challenges", href: "/learn/challenges" },
  { label: "Competitions", href: "/learn/competitions" },
  { label: "Lab Guides", href: "/learn/lab-guides" },
  { label: "Tech Insights", href: "/blog" },
  { label: "Projects", href: site.projects },
  { label: "Info", href: "/info" },
  { label: "Contact", href: "/contact" },
  { label: "Sign in", href: "/account" },
] as const;

/** Delivery options shown at checkout. Fees are placeholders until confirmed by the business. */
/**
 * Delivery options with their DEFAULT fees. The owner sets the real fees in Dashboard → Settings; read them with
 * `getDeliveryOptions()` (`lib/delivery.ts`). Same ids, labels and defaults as the backend's `lib/site.ts`.
 */
export const defaultDeliveryOptions = [
  { id: "inside-dhaka", label: "Inside Dhaka", fee: 70, note: "Home, hostel or office delivery in Dhaka city" },
  { id: "outside-dhaka", label: "Outside Dhaka", fee: 130, note: "Courier delivery to any district" },
  { id: "pickup", label: "Store pickup", fee: 0, note: "Collect from Adabor, Mohammadpur" },
] as const;

export type DeliveryId = (typeof defaultDeliveryOptions)[number]["id"];
export type DeliveryOption = { id: DeliveryId; label: string; fee: number; note: string };
export type DeliveryFees = Record<DeliveryId, number>;
export const deliveryIds = defaultDeliveryOptions.map((d) => d.id) as [DeliveryId, ...DeliveryId[]];
/** Highest fee the dashboard accepts for one delivery option (BDT); same limit as the backend. */
export const maxDeliveryFee = 5000;

/** The options with stored fees applied; anything missing or malformed keeps its default. */
export function withFees(stored: unknown): DeliveryOption[] {
  const fees = stored && typeof stored === "object" ? (stored as Record<string, unknown>) : {};
  return defaultDeliveryOptions.map((option) => {
    const fee = fees[option.id];
    return { ...option, fee: Number.isInteger(fee) && (fee as number) >= 0 && (fee as number) <= maxDeliveryFee ? (fee as number) : option.fee };
  });
}

export function whatsappLink(text: string) {
  return `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;
}
