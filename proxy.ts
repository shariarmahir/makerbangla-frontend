import { NextResponse, type NextRequest } from "next/server";
import { learningDestination, memberAccessPath } from "@/lib/account/profile";
import { MEMBER_COOKIE_NAME, readMemberSession } from "@/lib/account/service";
import { SESSION_COOKIE, verifySession } from "@/lib/admin/session";
import { readDb } from "@/lib/admin/db";
import { backendRequest, hasBackend } from "@/lib/backend";
import { articles } from "@/lib/data/articles";
import { products } from "@/lib/data/catalog";
import { labGuides, recipes } from "@/lib/data/learning";
import { competitions, teamChallenges } from "@/lib/challenges/catalog";
import { missions } from "@/lib/circuit-forge/model";

const recipeSlugs = new Set(recipes.map((recipe) => recipe.slug));
const known: Record<string, Set<string>> = {
  products: new Set(products.map((p) => p.slug)),
  learn: new Set([...recipeSlugs, "engineering-lab", "recipes", "lab-guides", "challenges", "competitions"]),
  blog: new Set(articles.map((a) => a.slug)),
};

const memberTools = new Set([
  "recipes/create",
  "projects/shared",
  "engineering-lab/create",
  "engineering-lab/circuit-cube",
  "engineering-lab/play/free-design",
  ...missions.map(({ id }) => `engineering-lab/play/${id}`),
]);

const learningDetails = new Set([
  ...memberTools,
  ...labGuides.map(({ department }) => `lab-guides/${department.toLowerCase()}`),
  ...teamChallenges.map(({ slug }) => `challenges/${slug}`),
  ...competitions.flatMap(({ slug }) => [`competitions/${slug}`, `challenges/competitions/${slug}`]),
]);

function privateLearningResponse(response: NextResponse) {
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("X-Robots-Tag", "noindex");
  return response;
}

export async function proxy(request: NextRequest) {
  const [, section = "", slug = "", ...rest] = request.nextUrl.pathname.split("/");

  // The backend owns its session. Dashboard pages and actions verify it before returning any private data.
  if (section === "dashboard") {
    const token = request.cookies.get(SESSION_COOKIE)?.value;
    if (hasBackend() ? Boolean(token) : verifySession(token)) return;
    return NextResponse.redirect(new URL("/account/team", request.url));
  }
  if (section === "products" && hasBackend() && !rest.length && /^[a-z0-9-]{1,80}$/.test(slug)) {
    const result = await backendRequest<unknown>(`/products/${slug}`);
    if (!result.ok && result.status === 404) return NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404 });
    return;
  }

  if (section === "learn") {
    const detail = [slug, ...rest].join("/");
    let knownPage = !slug || (!rest.length && known.learn.has(slug)) || learningDetails.has(detail);
    if (!knownPage && slug === "challenges" && rest.length === 1 && /^[a-z0-9-]{1,90}$/.test(rest[0])) {
      const { challenges } = await readDb();
      knownPage = challenges.some((item) => item.published && item.slug === rest[0]);
    }
    if (!knownPage) return NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404 });

    const feature = request.nextUrl.searchParams.get("feature");
    const memberFeature =
      (!rest.length && recipeSlugs.has(slug) && feature === "build") ||
      (rest.length === 1 && slug === "challenges" && (feature === "join" || feature === "share")) ||
      (rest.length === 1 && slug === "competitions" && (feature === "register" || feature === "share"));
    if (!memberFeature && !memberTools.has(detail)) return;

    const member = await readMemberSession(request.cookies.get(MEMBER_COOKIE_NAME)?.value);
    if (!member) {
      const next = learningDestination(request.nextUrl.pathname + request.nextUrl.search) ?? "/learn";
      const destination = new URL(memberAccessPath("/account", next), request.url);
      return privateLearningResponse(NextResponse.redirect(destination));
    }
    return privateLearningResponse(NextResponse.next());
  }

  // Unknown detail URLs get a real 404 status (the pages stream under Suspense, so status can't change later).
  if (rest.length || !known[section]?.has(slug)) {
    return NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404 });
  }
}

export const config = { matcher: ["/products/:slug+", "/learn/:path*", "/blog/:slug+", "/dashboard", "/dashboard/:path*"] };
