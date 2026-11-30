export const engineeringPaths = {
  student: "Engineering student",
  engineer: "Engineer",
  educator: "Educator",
  maker: "Maker or hobbyist",
} as const;

export type EngineeringPath = keyof typeof engineeringPaths;

export type MemberProfile = { name: string; email: string; path: EngineeringPath; discipline: string | null };

export type AccountFormState =
  | { error: string; fields?: Record<string, string>; destination?: never }
  | { destination: string; error?: never; fields?: never }
  | null;

export type AccountSearchParams = Promise<{ next?: string | string[] }>;

export function learningDestination(value: string | string[] | undefined) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")
    || value.length > 4096 || /[\\\s#]/.test(value)) return undefined;
  const url = new URL(value, "https://makerbangla.invalid");
  if (url.pathname !== "/learn" && !url.pathname.startsWith("/learn/")) return undefined;
  if (url.searchParams.has("_rsc")) url.searchParams.delete("_rsc");
  return url.pathname + url.search;
}

export function memberAccessPath(path: "/account" | "/account/signup", next?: string) {
  return next ? `${path}?${new URLSearchParams({ next })}` : path;
}

export type LearningFeature = "build" | "join" | "register" | "share";
export type LearningSearchParams = Promise<{ feature?: string | string[] }>;

export function learningFeaturePath(path: string, feature: LearningFeature) {
  return `${path}?feature=${feature}`;
}
