import { NextResponse, type NextRequest } from "next/server";
import { learningDestination, memberAccessPath } from "@/lib/account/profile";
import { MEMBER_COOKIE_NAME, readMemberSession } from "@/lib/account/service";
import { SESSION_COOKIE, verifySession } from "@/lib/admin/session";
import { privateTeamPath } from "@/lib/admin/team-path";
import { backendRequest, hasBackend } from "@/lib/backend";
import { articles } from "@/lib/data/articles";
import { products } from "@/lib/data/catalog";
import { labGuides, recipes } from "@/lib/data/learning";
import { competitions } from "@/lib/challenges/catalog";
import { isBuiltInChallenge } from "@/lib/challenges/published";
import { learningIndex } from "@/lib/learning-store";
import { missions } from "@/lib/circuit-forge/model";
import projectSlugs from "@/lib/data/maker-project-slugs.json";

const recipeSlugs = new Set(recipes.map((recipe) => recipe.slug));
const known: Record<string, Set<string>> = {
  products: new Set(products.map((p) => p.slug)),
  learn: new Set([...recipeSlugs, "engineering-lab", "recipes", "projects", "lab-guides", "challenges", "competitions"]),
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
  ...competitions.flatMap(({ slug }) => [`competitions/${slug}`, `challenges/competitions/${slug}`]),
]);

function privateLearningResponse(response: NextResponse) {
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("X-Robots-Tag", "noindex");
  return response;
}

const notFound = (request: NextRequest) => {
  const response = NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404 });
  response.headers.set("Cache-Control", "private, no-store");
  return response;
};

export async function proxy(request: NextRequest) {
  const [, section = "", slug = "", ...rest] = request.nextUrl.pathname.split("/");
  const teamPath = privateTeamPath();

  // Team sign-in at its private address (TEAM_SIGNIN_PATH); the public one then doesn't exist.
  if (teamPath && request.nextUrl.pathname.toLowerCase() === teamPath) {
    const response = NextResponse.rewrite(new URL("/account/team", request.url));
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }
  if (section === "account" && slug === "team") return teamPath ? notFound(request) : undefined;

  // The backend owns its session. Dashboard pages and actions verify it before returning any private data.
  // Signed out: with a private sign-in address the dashboard simply doesn't exist (no redirect that reveals it).
  if (section === "dashboard") {
    const token = request.cookies.get(SESSION_COOKIE)?.value;
    let signedIn = hasBackend() ? Boolean(token) : verifySession(token);
    // With a private sign-in address, a forged or expired backend token must get the same 404 as no token at all
    // (the pages stream, so their own check can no longer change the status). If the API is down, let the page decide.
    if (signedIn && teamPath && hasBackend()) {
      const me = await backendRequest<unknown>("/admin/auth/me", { token });
      signedIn = me.ok || (me.status !== 401 && me.status !== 403 && me.status !== 404);
    }
    if (signedIn) return;
    return teamPath ? notFound(request) : NextResponse.redirect(new URL("/account/team", request.url));
  }
  // Only detail pages are checked below (index pages such as /blog have their own route).
  if (!["products", "learn", "blog"].includes(section) || (section !== "learn" && !slug)) return;
  if (section === "products" && hasBackend() && !rest.length && /^[a-z0-9-]{1,80}$/.test(slug)) {
    const result = await backendRequest<unknown>(`/products/${slug}`);
    if (!result.ok && result.status === 404) return NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404 });
    return;
  }

  if (section === "learn") {
    const detail = [slug, ...rest].join("/");
    let knownPage = !slug || (!rest.length && known.learn.has(slug)) || learningDetails.has(detail);
    // Team challenges and maker projects: shipped ones (unless deleted or hidden) and ones published from the dashboard.
    // If the store can't be reached the page is let through; it shows its own error or 404.
    if (!knownPage && (slug === "challenges" || slug === "projects") && rest.length === 1 && /^[a-z0-9-]{1,90}$/.test(rest[0])) {
      const index = await learningIndex().catch(() => null);
      if (!index) return;
      knownPage = slug === "challenges"
        ? index.challenges.includes(rest[0]) || (isBuiltInChallenge(rest[0]) && !index.removedChallenges.includes(rest[0]))
        : index.projects.includes(rest[0]) || (projectSlugs.includes(rest[0]) && !index.removedProjects.includes(rest[0]));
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

// Pages only (the private team sign-in path can be any top-level name, so every page path passes through here).
export const config = { matcher: ["/((?!_next/|api/|media/|images/|brand/|favicon|icon|apple-icon|manifest|robots.txt|sitemap.xml|llms.txt).*)"] };
