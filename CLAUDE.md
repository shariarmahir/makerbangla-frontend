# Makerbangla Frontend

Makerbangla.com — "Let's Make a Better World". An education-first e-commerce store for engineering students, engineers and makers in Bangladesh: lab equipment, components and project kits (EEE, CSE, CE, Architecture, ME and more), plus a learning hub (circuit recipes, lab guides). Owner: Md. Khairul Alam (EEE, UAP). Built by Kandari Lab; all rights makerbangla.com.

## Stack

- Next.js 16 (App Router, Turbopack), React 19, TypeScript (strict)
- Tailwind CSS v4 (CSS-first config in `app/globals.css`), shadcn/ui (`components/ui`)
- Backend (planned, separate repo `../makerbangla-backend`): FastAPI or Fastify. Set `API_URL` to enable server integrations.

## Commands

- `npm run dev` — dev server (Turbopack)
- `npm run build` / `npm start` — production build / serve
- `npm run lint` — ESLint
- `npm run test:circuit-forge` — CircuitForge graph, timer, and progression tests (Node runs the TypeScript sources directly)

## Structure (no `src/`)

- `app/(store)/` — storefront routes (own layout with header/footer): `/`, `/shop`, `/products/[slug]`, `/brands`, `/learn`, `/learn/[slug]` (recipes), `/blog`, `/blog/[slug]`, `/learn/recipes` (recipe directory), `/learn/lab-guides` (department guides), `/learn/engineering-lab` (CircuitForge missions and free design), `/learn/challenges` (team briefs), `/learn/competitions` (events), `/checkout`, `/checkout/success`, `/contact` (contact form → dashboard Inbox; honeypot, per-IP and site-wide hourly caps), `/track` (customer order tracking: order number + phone, rate-limited, reads the dashboard store until the backend exists), `/wishlist`, `/info` (ordering, delivery, payment, quotes), `/account` (team/admin sign-in; customer accounts come with the backend), `/privacy`, `/terms`, `checkout/actions.ts` (place order). `app/` root keeps `layout.tsx` (html/body only), `not-found.tsx` (brings the store frame), `sitemap.ts`, `robots.ts`, `manifest.ts`, `actions.ts` (newsletter), `api/visit` (traffic beacon) and `media/[file]` (serves dashboard uploads)
- `app/dashboard/` — super admin + employee dashboard (see below)
- `proxy.ts` — redirects signed-out `/dashboard/*` requests to `/account` (signature check only), and returns a real 404 for unknown `/products/*`, `/learn/*` and `/blog/*` slugs (detail pages stream inside Suspense, so status can't change later)
- `components/layout` — utility strip (scrolls away), sticky header (logo, search, help/wishlist/cart) + primary nav with the categories mega menu, footer, cart sheet. Collections `/shop?collection=new` (isNew) and `/shop?collection=deals` (has oldPrice) are filters in `lib/catalog.ts`
- `components/home` — landing page sections, one file per section, in page order
- `components/dashboard` — dashboard shell (collapsible sidebar, topbar, alerts, team chat), `charts.tsx` (Apache ECharts, tree-shaken, canvas: glowing gradient lines, rounded bars on tracks, `ComboChart`, padded donuts, `RadialRings`, counting gauges, `Funnel`, `CalendarHeat`; CSS tokens are resolved to canvas colours at runtime, charts draw once when scrolled into view; props are plain data, formats by name), `icon.tsx` (`<Icon name>` — lucide-animated icons from `components/ui`, played on hover/focus of the nearest link, button or `[data-anim]` card; storefront pages keep static lucide icons), `palette.ts` (chart colours — keep out of client modules), `ui.tsx` (server-safe cards/KPIs/pills/tables), `kit.tsx` (client form kit, modal, toasts, `useAction`), and one manager per page
- `components/product` — product card, `ProductVisual` (cut-out or framed photo on a colourful stage), product actions (Buy Now, Add all to cart)
- `components/brand` — `BrandLogo` (Simple Icons glyph or typeset wordmark)
- `components/ui` — shadcn primitives and lucide-animated icons (added via the shadcn CLI from lucide-animated.com; do not hand-edit beyond theming)
- `lib/data` — catalog (categories, products), recipes + lab guides, Tech Insights articles, `cutouts.json` (slugs that have a transparent cut-out). Sample data until the backend exists.
- `lib/tones.ts` — colour tone per category / level (literal Tailwind classes)
- `lib/order.ts`, `lib/orders-store.ts`, `lib/receipt-pdf.ts` — order types, on-device receipt history, PDF receipt (jsPDF, loaded on click)
- `lib/catalog.ts` — query/filter/search helpers (server side)
- `lib/store.ts` — client cart/wishlist/recently-viewed store (`useSyncExternalStore` + localStorage)
- `lib/site.ts` — brand, contact and navigation config
- `lib/admin/` — dashboard back end: `types.ts`, `db.ts` (JSON file store `.data/db.json`, git-ignored; swap for API calls when the backend exists), `seed.ts` (catalog + banners + clearly-marked sample data), `session.ts` (HMAC session cookie + scrypt hashes), `auth.ts` (`getUser`/`requireUser`/`assertUser`), `action.ts` (`run()` wrapper: re-check session + access, zod-validate, refresh), `actions/*` (server actions per area), `metrics.ts` (aggregations), `pdf.ts` (invoice/receipt/quotation/report PDFs)
- `public/brand` — logo assets; `public/images` — optimized WebP product and banner images

## Learning Hub

- The overview leads to separate recipe, department guide, team challenge, competition, and CircuitForge pages. Existing recipe URLs stay canonical. Legacy competition details redirect to `/learn/competitions/[slug]`.
- CircuitForge (`/learn/engineering-lab`) uses a bounded low-voltage breadboard model with electrode pin order, rails, jumper nets, and calculated DC measurements. Missions, free design, and Circuit Cube run in the browser. Designs and game progress are local to the device.
- The parts drawer links known Makerbangla products. The workbench can export the current parts list.
- Team challenge scheduling and fees are confirmed by email. Competition information links to official organizers and can be filtered by entry, audience, and schedule.

## Next.js 16 notes

- `cacheComponents` + `partialPrefetching` are on. Read `params`/`searchParams` only inside a `<Suspense>`-wrapped child (see `app/shop/page.tsx`, `app/products/[slug]/page.tsx`), otherwise the dev overlay reports "URL data outside of Suspense". `dynamicParams`/`dynamic`/`revalidate` segment configs are not allowed. Page files may only export Next's page fields.
- No `new Date()` in server components outside a `"use cache"` function (see footer year).
- `next/image` uses `preload` (not `priority`); allowed `quality` values are set in `next.config.ts`.
- Docs for this exact version live in `node_modules/next/dist/docs/`.

## Design rules

- Visual reference: AUTOZPRO-style dense retail layout, colourful Gen-Z tiles. Section order on `/` must stay: top bar → header → nav → component finder (yellow) → hero (watermark style) → category rail → campaign tiles → animated feature strip → deals + newsletter → two category showcase rows → promo rotator (offer note + price in its right column) → two more category showcase rows → closing promos → brand strip → Education Hub + Make Your Recipe → two more category rows → Tech Insights (midnight duotone feature story + four tone tiles; `ArticleCard` is shared with `/blog`, tone by topic) → contact CTA → customer reviews (`components/home/reviews.tsx` + `review-marquee.tsx`: light section, title only, demo-style portrait cards on navy/yellow/blue hero gradients — name/role on top, portrait cut-out (or a quote mark when a review has no photo), real stars + quote over a midnight fade — in a continuous brand-strip marquee inside the container, paused on hover; approved, non-sample reviews only under `"use cache"` + `cacheTag("reviews")`, hidden when there are none. `review-preview.ts` holds invented design-preview people with owner-supplied portraits (`public/images/reviews/preview`) — rendered only in `next dev` while no real review exists; never show them live or present them as customers. The "Write a review" composer (`review-composer.tsx`) is not mounted on the home page) → footer (dark midnight: CTA card with the drifting `.footer-edge` brand border, delivery/payment facts from `deliveryOptions`, logo with no plate behind it, five link columns, outlined wordmark, animated `.kandari` "Built by Kandari Lab" credit, back-to-top).
- Tokens live in `app/globals.css` (`--color-brand`, `--color-accent-yellow`, `--color-ink`, `--color-sale`, `--color-tile-*`, `--color-soft`, `--color-line`). Never hard-code hex values in components (Simple Icons brand colours are data, not styling).
- Palette: white, yellow `#FFD850` (`tile-yellow`, `accent-yellow`), light blue `#009EFF` (`tile-blue`, `brand`) and dark blue `#1A49AF` (`tile-navy`, `brand-strong`, `primary`), plus tints/shades (`tile-butter`, `tile-sky`, `tile-midnight`); coral only for sale/advanced. The logo artwork itself is never recoloured. Font pairing is fixed: on white → light blue, on yellow → dark blue, on light blue → white, on dark blue → yellow. `lib/tones.ts` encodes this per tone (`text`, `muted`, `offer`, `button`) — use those fields instead of choosing text colours by hand. No greens, teals, pinks or violets.
- Product cards (`components/product/product-card.tsx`): solid tone card, product cut-out in a fixed frame (`aspect-[1/0.84]`, `-mt-8`) so every product rises the same amount above the top edge and fades into the card; discount as the shared animated `OfferBadge` sticker (`components/product/offer-badge.tsx`, also used on deals cards and product pages; coral on light tones, yellow on dark) on the top-left corner, or "New" as plain bold type; no category label above the title (on any card); bold two-line title, two-line summary; price with the wishlist heart and quick-add cart beside it (below `sm` the two icons sit beside Buy Now). No chip/background behind the heart or any text (the offer sticker is the one deliberate exception). Wrap cards in `productGrid` (extra top padding/row gap for the overflow) — never `overflow-hidden` on a card grid.
- Category head tiles (`components/home/category-showcase.tsx`): title, sub-categories as hairline-divided rows with arrows, the hero product fully visible in the remaining space, and the item count inside the "View all" button.
- All buttons use `components/ui/magic-button.tsx` (3D push button): `MagicButton` (button), `MagicLink` (Next link), `MagicAnchor` (tel/mailto/hash), `MagicFace` (visual only, inside an already-clickable card). `rainbow` (brand-colour animated edge) only on primary CTAs; small icon buttons (heart, quick-add, qty, carousel arrows) stay plain.
- Prices are shown as "BDT 1,250" via `bdt()` — never the ৳ glyph.
- Font: Inter via `next/font`; prices use tabular numerals (`tabular-nums`).
- Copy: no eyebrow labels above headings and no filler sub-notes under them. Keep it clean.
- Product images use `ProductVisual`: transparent cut-outs (`public/images/cutouts`, max 1400px) float with `.cutout-shadow`. They are made by cropping the source photo to the product, upscaling small crops 4× with Real-ESRGAN, then removing the background with an ML model. Sources: SparkFun studio photos (CC BY 2.0) where SparkFun sells the same part, otherwise Wikimedia Commons; a few items with no usable photo are vector illustrations (no credit entry). Never put a white plate or border behind a product image.
- Scrolling (storefront only, mounted in `app/(store)/layout.tsx`): `components/layout/smooth-scroll.tsx` runs Lenis (lerp 0.1, smooth wheel, native touch, anchors offset to the sticky header; off for reduced motion; stops while a sheet sets `overflow: hidden` on body/html or a `<dialog open>` exists — mark other nested scrollers `data-lenis-prevent` if needed). `scroll-ruler.tsx` is the getartcraft-style ruler scrollbar (lg + fine pointer only; hides the native bar via `html[data-ruler]`, body gets a `--ruler-rail` gutter): 0–100 scale, visible-range block, progress line blending blue → yellow with a rolling-digit %, blue above / yellow below, hover guide, click or drag to jump. `app/(store)/template.tsx` gives each navigation the `.page-in` rise (animation fill `backwards` only, so no transform stays on the page).
- Motion: CSS for hover/reveal/marquee; `motion` only for lucide-animated icons, the promo rotator, the yellow top-bar ticker (`components/layout/top-ticker.tsx`: Dhaka-time greeting, then featured / offer / delivery / new arrivals / deals countdown / lab equipment — all built from catalog data, never invented sales or shipment figures) and the order-success check. Everything respects `prefers-reduced-motion`.

## Data honesty

- Never invent ratings, reviews, stock or compatibility claims. Specs must be factual for the named part.
- Prices in `lib/data/catalog.ts` are placeholder sample prices (BDT) until the backend supplies live data.
- Product photos are from SparkFun (CC BY 2.0) and Wikimedia Commons, credited per product via `imageCredit` (`lib/data/image-credits.json`), and must be replaced by owned photography before launch.
- Checkout (`/checkout`) re-prices every line from the catalog on the server and POSTs the order to `${API_URL}/orders`. Without `API_URL` it works as a marked preview in development and refuses in production (asks the customer to call) so no order is silently lost. Payment is cash on delivery / pay at pickup only.
- Delivery fees in `lib/site.ts` (`deliveryOptions`) and the "Cash On Delivery" feature claim are placeholders until confirmed by the business.
- The newsletter action only forwards to `API_URL` when set.

## Security

- Security headers + CSP in `next.config.ts`. Keep `img-src` to `'self'` (all images are local).
- Validate every external input (search params, server action payloads, localStorage) — see `lib/catalog.ts` and `lib/store.ts`.
- No secrets in client code; only `NEXT_PUBLIC_*` env vars reach the browser.
- Public writes (contact, reviews, newsletter, checkout, order tracking, sign-in, visit beacon) are rate-limited with `lib/rate-limit.ts`: per client IP plus a site-wide cap. `clientIp()` trusts only edge-written headers — on Vercel `x-vercel-forwarded-for`; elsewhere the header named in `CLIENT_IP_HEADER` (e.g. `x-real-ip` set by nginx), else the last X-Forwarded-For entry. Never read the first X-Forwarded-For entry (client-controlled). Self-hosting needs a proxy in front.
- `<html>`/`<body>` carry `suppressHydrationWarning` only for attributes browser extensions inject (QuillBot, Grammarly); it does not hide content mismatches.

## SEO

- Root metadata in `app/layout.tsx` (title template, OG, Twitter, canonical via `metadataBase`).
- JSON-LD: Organization + WebSite SearchAction on `/`, Product on product pages.
- `sitemap.ts` lists every product; `public/llms.txt` summarizes the site for LLM crawlers.

## Dashboard

- Sign in at `/account` (navbar "Sign in"). Works with **no env vars** (plain Vercel deploy): the super admin email + salted scrypt hash default in `lib/admin/admin-account.ts` (`ADMIN_EMAIL` / `ADMIN_PASSWORD_HASH`, format `scrypt:<salt>:<hash>`, override them), and the session key falls back to `MB_SESSION_KEY`, which `next.config.ts` generates randomly per build and inlines into server code only (`session.ts` is `server-only`; a new deploy signs everyone out). Set `SESSION_SECRET` (≥32 chars) for sessions that survive deploys. Never put a plaintext password in code. A password changed in Settings is stored hashed in the store and wins. The cookie is `__Host-mb_session` in production (`mb_session` in dev; httpOnly, Secure, sameSite lax, 12 h); sign-in is rate-limited per IP and per account.
- Hosting: the JSON store needs a writable, persistent disk (VPS / `next start`; set `DATA_DIR` to choose the folder). On Vercel it falls back to `/tmp`, which is per instance and wiped on cold starts — fine for a demo, but dashboard edits, new employees, uploads and changed passwords won't persist until the store is moved to the backend or a database.
- Employees are created in Team: username is generated, a one-time password is shown once; reset/pause/delete bump `sessionVersion` so old sessions die. Access is per area (`sections` in `lib/admin/types.ts`); everyone has their own tasks, calendar notes, leave and chat. Team, Data tools, deleting orders and resetting products are super-admin only. Every page calls `requireUser(area)` and every action goes through `run(area, schema, …)` — never trust the proxy or the client alone.
- Order flow (`actions/orders.ts`): website orders arrive as New (`pending`) → the super admin approves (auto-assigned to the active orders employee with the fewest open orders) or rejects with a reason → Packed → On the way (courier + tracking required; pickup orders skip it) → Delivered (settles any due as cash). Approve, reject/cancel, assign and delete are super-admin only; staff move approved orders on, record payments and add team notes. Labels live in `statusLabel` (`types.ts`).
- Routes: `/dashboard` (owner: "Needs your decision" inbox for orders/leave/leads, KPIs, revenue, conversion funnel, order heatmap; employee: their orders and tasks), `/orders` (All orders first: filters for period, payment, handler, sort and "stuck over 24 h", bulk approve/next step/ship/assign; then the live board as one wrapping row per stage, no inner scrollbars; order detail can create a task linked to the order; order detail with stepper, notes and documents, history timeline, quotations), `/invoices` (Create invoice with discount / payment now / hand-over; invoices, per-payment receipts and delivery challans as PDF — numbers INV-/RCT-/DC- derived from the order id in `components/dashboard/order-docs.ts`), `/calculator` (pricing, import landed cost, break-even, margin↔markup), `/products` (CRUD, offer price, image upload, CSV bulk import/export, stock), `/promotions` (home-page banners — saving calls `updateTag("promos")`, `PromoRotator` reads the store under `"use cache"`), `/clients` (traffic by platform/country, leads, top customers), `/finance` (expenses, calculator, weekly/monthly/yearly PDF reports), `/tasks` (kanban, calendar notes with Google Calendar links; a task given to someone else waits for them to Accept, or Decline with a required reason the owner sees — staff home shows these as a notification card; Team cards have "Assign task"), `/inbox` (Inbox & email, `clients` area: Reviews tab publishes/hides/replies to customer reviews — sample reviews can never be published; website messages need approval, then reply, add as lead, spam/archive; compose with templates; sent log), `/team`, `/settings`.
- Email (`lib/admin/mail.ts`): with `RESEND_API_KEY` + `MAIL_FROM` set, replies and new emails are sent from the server (Resend HTTP API); without them the dashboard opens the user's mail app pre-filled and logs it as "Mail app". Subjects are single-line (no header injection).
- Uploads: `uploadImage` re-encodes to WebP with sharp (max 4 MB in, 1600 px out) into `.data/media`, served by `app/media/[file]`. Server action body limit is 5 MB (`next.config.ts`).
- Demo: `/account` offers one-click sign-in as the sample dispatch employee (`DEMO_EMPLOYEE` in `admin-account.ts`) only while the store holds no real orders, leads or website messages (`lib/admin/demo.ts`). The first real one closes the demo and ends live demo sessions (`getUser`). Clear sample data before going live.
- Sample data: every seeded order/expense/lead/team member/task/traffic day is flagged `sample`; Settings → Clear sample data removes them. Preview checkout orders (no `API_URL`, dev) are written to the store too. Traffic comes from `VisitBeacon` → `/api/visit` (cookieless counts, no IPs, honours Do Not Track; country only when the host sends a country header).
- `app/dashboard/loading.tsx` is the Suspense boundary that keeps page-to-page navigation instant (pages check the session per request). Keep it.
- The store's cache and write queue live on `globalThis` so every module copy in one server shares them. Promo links must be on-site (`/…`, never `//host`).
- Dashboard pages render per request: use `requestNow()` from `metrics.ts` instead of `Date.now()` in server components, and never import values (only types/components) from `"use client"` modules into server code.
