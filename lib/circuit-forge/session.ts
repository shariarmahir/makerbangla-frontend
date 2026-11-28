export const timerModes = {
  relaxed: { label: "Relaxed", note: "Build at your own pace." },
  standard: { label: "Standard", note: "Use the mission's recommended time." },
  speedrun: { label: "Speedrun", note: "Beat half the allotted time for extra coins." },
  exam: { label: "Exam", note: "Two hints. Each pause costs 10 seconds." },
  custom: { label: "Custom", note: "Set the time you want to practise with." },
} as const;

export type TimerMode = keyof typeof timerModes;

export type BuildClock = {
  startedAt: number;
  deadline: number | null;
  pausedAt: number | null;
  pausedMs: number;
};

export function startClock(now: number, mode: TimerMode, custom: number, standardMinutes: number): BuildClock {
  const minutes = mode === "custom" && Number.isInteger(custom) && custom >= 1 && custom <= 180 ? custom : standardMinutes;
  return {
    startedAt: now,
    deadline: mode === "relaxed" ? null : now + minutes * 60_000,
    pausedAt: null,
    pausedMs: 0,
  };
}

export function togglePause(clock: BuildClock, now: number, mode: TimerMode): BuildClock {
  if (mode !== "relaxed" && mode !== "exam") return clock;
  if (clock.pausedAt !== null) {
    const pauseDuration = Math.max(0, now - clock.pausedAt);
    return {
      ...clock,
      pausedAt: null,
      pausedMs: clock.pausedMs + pauseDuration,
      deadline: clock.deadline === null ? null : clock.deadline + pauseDuration,
    };
  }
  const deadline = clock.deadline === null ? null : clock.deadline - 10_000;
  return { ...clock, pausedAt: deadline !== null && deadline <= now ? null : now, deadline };
}

export function clockReading(clock: BuildClock | null, now: number) {
  if (!clock) return { elapsed: 0, remaining: null };
  const time = clock.pausedAt ?? Math.max(clock.startedAt, now);
  return {
    elapsed: Math.max(0, time - clock.startedAt - clock.pausedMs),
    remaining: clock.deadline === null ? null : Math.max(0, clock.deadline - time),
  };
}

export function calculateReward(clock: BuildClock, now: number, mode: TimerMode) {
  const { elapsed, remaining } = clockReading(clock, now);
  if (remaining === 0) return { experience: 0, coins: 0 };
  const early = remaining !== null && elapsed <= remaining;
  return { experience: 100, coins: 20 + (early ? mode === "speedrun" ? 15 : 5 : 0) };
}

type Reward = { experience: number; coins: number };
type Profile = Readonly<Record<string, Reward>>;

const rankThresholds = [
  { title: "Student", experience: 0 },
  { title: "Builder", experience: 100 },
  { title: "Technician", experience: 300 },
  { title: "Engineer", experience: 600 },
  { title: "Master Engineer", experience: 1000 },
  { title: "Lab Director", experience: 1500 },
] as const;

const storageKey = "makerbangla-circuit-forge-rewards-v1";
const profileChanged = "makerbangla-circuit-forge-profile";
const emptyProfile: Profile = Object.freeze({});
let cachedProfile = emptyProfile;
let cachedRaw: string | null = null;
let unavailable = false;

const safeId = /^[a-z][a-z0-9-]{0,63}$/;

export function parseProfile(raw: string | null): Profile {
  if (!raw || raw.length > 6_000) return emptyProfile;
  try {
    const stored: unknown = JSON.parse(raw);
    if (!stored || typeof stored !== "object" || Array.isArray(stored)) return emptyProfile;
    const rewards = Object.entries(stored).slice(0, 40).flatMap(([id, value]) =>
      safeId.test(id) && value && typeof value === "object" && value.experience === 100 &&
      Number.isInteger(value.coins) && value.coins >= 20 && value.coins <= 35
        ? [[id, { experience: 100, coins: value.coins }] as const]
        : [],
    );
    return Object.fromEntries(rewards);
  } catch {
    return emptyProfile;
  }
}

export function readProfile(): Profile {
  if (unavailable) return cachedProfile;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cachedProfile = parseProfile(raw);
    }
  } catch {
    unavailable = true;
  }
  return cachedProfile;
}

export const initialProfile = () => emptyProfile;

export function subscribeProfile(listener: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === storageKey || event.key === null) listener();
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener(profileChanged, listener);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(profileChanged, listener);
  };
}

export function awardMission(id: string, reward: Reward): boolean {
  const previous = readProfile();
  if (!safeId.test(id) || Object.hasOwn(previous, id) || Object.keys(previous).length >= 40) return false;
  if (reward.experience !== 100 || !Number.isInteger(reward.coins) || reward.coins < 20 || reward.coins > 35) return false;
  cachedProfile = { ...previous, [id]: reward };
  cachedRaw = JSON.stringify(cachedProfile);
  try {
    window.localStorage.setItem(storageKey, cachedRaw);
    unavailable = false;
  } catch {
    unavailable = true;
  }
  window.dispatchEvent(new Event(profileChanged));
  return true;
}

export function profileSummary(profile: Profile) {
  const completed = Object.keys(profile).length;
  const experience = completed * 100;
  const coins = Object.values(profile).reduce((total, reward) => total + reward.coins, 0);
  const rank = rankThresholds.findLast((candidate) => candidate.experience <= experience) ?? rankThresholds[0];
  return { completed, experience, coins, rank: rank.title };
}
