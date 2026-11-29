import { Suspense } from "react";
import { SiteFooter } from "@/components/layout/site-footer";
import { ScrollRuler } from "@/components/layout/scroll-ruler";
import { SiteHeader } from "@/components/layout/site-header";
import { SmoothScroll } from "@/components/layout/smooth-scroll";
import { SocialDock } from "@/components/layout/social-dock";
import { TechBackdrop } from "@/components/layout/tech-backdrop";
import { VisitBeacon } from "@/components/layout/visit-beacon";

/** Storefront frame: header, main, footer. The dashboard has its own frame. */
export default function StoreLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <a id="top" href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-ink focus:px-4 focus:py-2 focus:text-white">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
      <Suspense><VisitBeacon /></Suspense>
      <SmoothScroll />
      <ScrollRuler />
      <TechBackdrop />
      <SocialDock />
    </>
  );
}
