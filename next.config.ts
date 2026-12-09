import { randomBytes } from "node:crypto";
import type { NextConfig } from "next";
import { PHASE_PRODUCTION_SERVER } from "next/constants";

const isDev = process.env.NODE_ENV !== "production";

// All images and fonts are self-hosted, so the policy can stay tight.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  // Maker project build videos (privacy-enhanced YouTube player only). Site-wide, because a client-side navigation
  // keeps the policy of the first page loaded, so a per-route rule would block videos reached from other pages.
  "frame-src https://www.youtube-nocookie.com",
  `connect-src 'self'${isDev ? " ws:" : ""}`,
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  // Apex only for now: subdomains (mail, webmail, the old cPanel host) may not all have HTTPS until the DNS move is
  // finished. Add "; includeSubDomains; preload" once every subdomain serves HTTPS.
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig = (phase: string): NextConfig => ({
  // Session signing key for deploys without SESSION_SECRET: random per build, inlined into server code only
  // (lib/admin/session.ts, marked server-only). `next start` keeps the key the build inlined.
  // A SESSION_SECRET shorter than 32 characters is ignored (lib/admin/session.ts), so it gets the fallback key too.
  env: phase === PHASE_PRODUCTION_SERVER || (process.env.SESSION_SECRET?.length ?? 0) >= 32 ? {} : { MB_SESSION_KEY: randomBytes(32).toString("base64url") },
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // Dashboard image uploads (max 4 MB) go through a server action.
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
  reactStrictMode: true,
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75, 85],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  turbopack: {
    rules: {
      "*.css": {
        // Let Next scope CSS Modules and generate their class-name exports.
        condition: { not: { path: /\.module\.css$/ } },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Easy-to-remember dashboard address for the owner; the proxy sends signed-out visitors to /account/team.
  async redirects() {
    return [{ source: "/admin", destination: "/dashboard", permanent: false }];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/dashboard/:path*", headers: [{ key: "Content-Security-Policy", value: csp.replace("frame-src https://www.youtube-nocookie.com", "frame-src 'self' blob:") }] },
      // Not content-hashed: product photos will be replaced under the same names before launch, so no "immutable".
      { source: "/images/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
      { source: "/brand/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
    ];
  },
});

export default nextConfig;
