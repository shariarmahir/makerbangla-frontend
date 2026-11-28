import { cacheTag } from "next/cache";
import { readDb } from "@/lib/admin/db";
import { backendRequest, hasBackend } from "@/lib/backend";
import type { Review } from "@/lib/admin/types";
import { ReviewMarquee } from "./review-marquee";
import { previewReviews } from "./review-preview";

/** Keep drafts, hidden entries and sample reviews out of storefront data. */
export async function publishedReviews() {
  "use cache";
  cacheTag("reviews");
  if (hasBackend()) {
    const result = await backendRequest<Pick<Review, "id" | "createdAt" | "name" | "role" | "rating" | "text" | "reply">[]>("/reviews");
    return result.ok ? result.data : [];
  }
  const { reviews } = await readDb();
  return reviews.filter((review) => review.status === "approved" && !review.sample)
    .map(({ id, createdAt, name, role, rating, text, reply }) => ({ id, createdAt, name, role, rating, text, reply }));
}

export async function Reviews() {
  const real = await publishedReviews();
  // Design preview (invented people) only in `next dev` and only until a real approved review exists.
  const cards = real.length ? real.slice(0, 12) : process.env.NODE_ENV === "development" ? previewReviews : [];
  if (!cards.length) return null;

  return (
    <section data-ruler-label="Reviews" id="reviews" aria-labelledby="reviews-title" className="scroll-mt-32 overflow-hidden bg-soft pt-14 pb-4 sm:pt-20 sm:pb-6">
      <header className="container-x mb-10 sm:mb-12">
        <h2 id="reviews-title" className="text-[clamp(2rem,4.2vw,3.1rem)] leading-tight font-black tracking-[-0.03em] text-ink">
          Real words. <span className="text-brand">Real builds.</span>
        </h2>
      </header>
      {/* The strip runs edge to edge so cards enter and leave at the screen edge, not mid-page. */}
      <ReviewMarquee reviews={cards} />
    </section>
  );
}
