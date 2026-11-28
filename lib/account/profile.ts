export const engineeringPaths = {
  student: "Engineering student",
  engineer: "Engineer",
  educator: "Educator",
  maker: "Maker or hobbyist",
} as const;

export type EngineeringPath = keyof typeof engineeringPaths;

export type MemberProfile = { name: string; email: string; path: EngineeringPath; discipline: string | null };

export type AccountFormState = { error: string; fields?: Record<string, string> } | null;
