import type { MarqueeReview } from "./review-marquee";

/**
 * DESIGN PREVIEW ONLY — invented people, never customers.
 * `reviews.tsx` renders these in `next dev` only, and only while no real approved review exists.
 * Never show them on the live site, never move them into the review store, never label them as customers.
 * Portraits: owner-supplied images in /public/images/reviews/preview (backgrounds removed).
 */
export const previewReviews: MarqueeReview[] = [
  { id: "p-zara", name: "Zara Rahman", role: "EEE student", rating: 5, tone: "navy", photo: "/images/reviews/preview/zara.webp", text: "Got my full sessional kit in one order — the parts list matched the lab sheet exactly." },
  { id: "p-rayan", name: "Rayan Ahmed", role: "Mechanical student", rating: 5, tone: "yellow", photo: "/images/reviews/preview/rayan.webp", text: "Stepper and driver arrived next day. The recipe guide saved our thesis demo." },
  { id: "p-nuha", name: "Nuha Haque", role: "CSE student", rating: 5, tone: "blue", photo: "/images/reviews/preview/nuha.webp", text: "ESP32 boards worked first try and the pinout notes were spot on." },
  { id: "p-ayaan", name: "Ayaan Hossain", role: "IoT maker", rating: 4, tone: "navy", photo: "/images/reviews/preview/ayaan.webp", text: "Clean packaging, clear product notes. Would love more USB-C variants in stock." },
  { id: "p-inaaya", name: "Inaaya Kabir", role: "Architecture student", rating: 5, tone: "yellow", photo: "/images/reviews/preview/inaaya.webp", text: "Balsa, foam board and scale rulers in one place — model week sorted." },
  { id: "p-zayan", name: "Zayan Karim", role: "EEE student", rating: 5, tone: "blue", photo: "/images/reviews/preview/zayan.webp", text: "Tested my circuit in Lab Kitchen first, then ordered exactly those parts." },
  { id: "p-arisha", name: "Arisha Chowdhury", role: "Robotics club lead", rating: 5, tone: "navy", photo: "/images/reviews/preview/arisha.webp", text: "Quotation for our club order came within a day, invoice and challan in order." },
];
