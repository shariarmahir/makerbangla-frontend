/**
 * The team sign-in page lives at a private address when `TEAM_SIGNIN_PATH` is set (e.g. `/staff-3f9c2a7b51d4e6c0`):
 * the public `/account/team` then answers 404, signed-out `/dashboard` visits answer 404 instead of redirecting,
 * and nothing on the site links to it. It's one extra layer on top of passwords and rate limits, never a
 * replacement for them. Unset (development), sign-in stays at `/account/team`.
 */
const PUBLIC_PATH = "/account/team";
let warned = false;

/** The private path, or null when none (or an unusable one) is configured. */
export function privateTeamPath(): string | null {
  const raw = process.env.TEAM_SIGNIN_PATH?.trim().toLowerCase();
  if (!raw) return null;
  if (/^\/[a-z0-9-]{12,80}$/.test(raw) && !/^\/(account|dashboard|admin|api|learn|products|blog|shop|media|_next)(\/|-|$)/.test(raw)) return raw;
  if (!warned) {
    warned = true;
    console.error("TEAM_SIGNIN_PATH must look like /staff-<at least 12 letters, digits or dashes>; using /account/team.");
  }
  return null;
}

/** Where team members sign in. */
export const teamSignInPath = () => privateTeamPath() ?? PUBLIC_PATH;
