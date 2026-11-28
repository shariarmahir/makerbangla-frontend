import type { MagicButtonVariant } from "@/components/ui/magic-button";

/** Slide stages. Font colour is paired with the background (yellow → dark blue, dark blue → yellow, light blue → white). */
export const heroTones = {
  yellow: {
    bg: "bg-[radial-gradient(ellipse_at_62%_42%,color-mix(in_srgb,var(--color-tile-yellow)_25%,white)_0%,var(--color-tile-butter)_22%,var(--color-tile-yellow)_62%,color-mix(in_oklab,var(--color-tile-yellow)_88%,var(--color-sale))_100%)]",
    fg: "text-tile-navy",
    watermark: "text-white/60",
    button: "default",
  },
  navy: {
    bg: "bg-[radial-gradient(ellipse_at_62%_40%,color-mix(in_srgb,var(--color-tile-blue)_45%,var(--color-tile-navy))_0%,var(--color-tile-navy)_42%,var(--color-tile-midnight)_100%)]",
    fg: "text-tile-yellow",
    watermark: "text-white/[0.08]",
    button: "accent",
  },
  blue: {
    bg: "bg-[radial-gradient(ellipse_at_62%_42%,color-mix(in_srgb,var(--color-tile-blue)_50%,white)_0%,var(--color-tile-blue)_55%,color-mix(in_srgb,var(--color-tile-blue)_80%,var(--color-tile-navy))_100%)]",
    fg: "text-white",
    watermark: "text-white/25",
    button: "default",
  },
  sky: {
    bg: "bg-[radial-gradient(ellipse_at_62%_42%,white_0%,color-mix(in_srgb,var(--color-tile-sky)_35%,white)_35%,var(--color-tile-sky)_100%)]",
    fg: "text-tile-blue",
    watermark: "text-tile-blue/[0.09]",
    button: "brand",
  },
} satisfies Record<string, { bg: string; fg: string; watermark: string; button: MagicButtonVariant }>;
