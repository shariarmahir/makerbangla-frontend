"use client";

import Link from "next/link";
import { memo, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  awardMission, calculateReward, clockReading, initialProfile, profileSummary, readProfile,
  startClock, subscribeProfile, timerModes, togglePause,
  type BuildClock, type TimerMode,
} from "@/lib/circuit-forge/session";
import { CircuitWorkbench } from "./circuit-workbench";

const SessionWorkbench = memo(CircuitWorkbench);
const action = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition-colors";
const secondary = "border border-line bg-white text-ink hover:border-brand";
const primary = "bg-tile-yellow text-ink hover:bg-tile-butter";
const selectStyle = "min-h-11 w-full rounded-xl border border-line bg-white px-3 text-sm font-semibold text-ink";
const clockSnapshot = () => Math.floor(Date.now() / 1000) * 1000;
const initialClockSnapshot = () => 0;

function subscribeClock(callback: () => void) {
  const timer = window.setInterval(callback, 500);
  return () => window.clearInterval(timer);
}

function renderTime(milliseconds: number, countdown = false) {
  const seconds = countdown ? Math.ceil(milliseconds / 1000) : Math.floor(milliseconds / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function PlayerStats() {
  const profile = useSyncExternalStore(subscribeProfile, readProfile, initialProfile);
  const { experience, coins, rank } = profileSummary(profile);
  return (
    <ul aria-label="Local player progress" className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm font-bold">
      <li>{rank}</li>
      <li className="tabular-nums">{experience} XP</li>
      <li className="tabular-nums">{coins} coins</li>
    </ul>
  );
}

type Props = {
  missionId: string;
  projectId?: string;
  recommendedMinutes: number;
  relatedRecipe?: { path: string; title: string };
  kit?: { path: string; title: string };
  badge: string;
};

export function BuildSession({ missionId, projectId, recommendedMinutes, relatedRecipe, kit, badge }: Props) {
  const freeDesign = missionId === "free-design";
  const sessionRef = useRef<HTMLDivElement>(null);
  const [fullScreen, setFullScreen] = useState<"native" | "expanded" | null>(null);
  const [wide, setWide] = useState(true);
  const [clock, setClock] = useState<BuildClock | null>(null);
  const [mode, setMode] = useState<TimerMode>("relaxed");
  const [custom, setCustom] = useState("10");
  const [hints, setHints] = useState(2);
  const [finish, setFinish] = useState<{ at: number; text: string } | null>(null);
  const now = useSyncExternalStore(subscribeClock, clockSnapshot, initialClockSnapshot);
  const profile = useSyncExternalStore(subscribeProfile, readProfile, initialProfile);
  const { elapsed, remaining } = clockReading(clock, finish?.at ?? now);
  const isPaused = clock?.pausedAt != null;
  const timedOut = remaining === 0;
  const hasBadge = Object.hasOwn(profile, missionId);
  const canPause = clock && !finish && !timedOut && (mode === "relaxed" || mode === "exam");
  const validMinutes = /^\d{1,3}$/.test(custom) && Number(custom) >= 1 && Number(custom) <= 180;

  useEffect(() => {
    const update = () => {
      if (document.fullscreenElement !== sessionRef.current) setFullScreen((current) => current === "native" ? null : current);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented && !sessionRef.current?.querySelector("dialog[open]")) {
        setFullScreen((current) => current === "expanded" ? null : current);
      }
    };
    document.addEventListener("fullscreenchange", update);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("fullscreenchange", update);
      document.removeEventListener("keydown", escape);
    };
  }, []);

  async function toggleFullScreen() {
    const target = sessionRef.current;
    if (!target) return;
    if (document.fullscreenElement === target) {
      await document.exitFullscreen();
      return;
    }
    if (fullScreen === "expanded") {
      setFullScreen(null);
      return;
    }
    try {
      await target.requestFullscreen();
      setFullScreen("native");
    } catch {
      setFullScreen("expanded");
    }
  }

  function begin() {
    if (mode === "custom" && !validMinutes) return;
    setClock(startClock(Date.now(), mode, Number(custom), recommendedMinutes));
    setHints(2);
    setFinish(null);
  }

  const onSuccess = useCallback((id: string) => {
    if (id !== missionId || finish || !clock || isPaused) return;
    const at = Date.now();
    const reward = calculateReward(clock, at, mode);
    let message = "Your circuit passed. This mission's first-clear reward is already in your profile.";
    if (reward.experience === 0) {
      message = "Your circuit passed after time expired. Start another attempt to earn the first-clear reward.";
    } else if (awardMission(missionId, reward)) {
      message = `You earned ${reward.experience} XP, ${reward.coins} coins and the ${badge} badge.`;
    }
    setFinish({ at, text: message });
  }, [missionId, finish, clock, isPaused, mode, badge]);

  const useExamHint = useCallback(() => setHints((value) => Math.max(0, value - 1)), []);

  return (
    <div ref={sessionRef} data-forge-fullscreen={fullScreen ?? undefined} data-forge-fit-width={wide}
      style={wide && !fullScreen ? { width: "calc(100dvw - 2rem)", marginInline: "calc((100% - (100dvw - 2rem)) / 2)" } : undefined}
      className={`space-y-4 ${fullScreen ? "overflow-y-auto overscroll-contain bg-soft p-3 sm:p-6" : ""} ${fullScreen === "expanded" ? "fixed inset-0 z-[100]" : ""}`}>
      <section aria-labelledby="session-heading" className="rounded-2xl border border-line bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="session-heading" className="text-base font-extrabold text-ink">Timer</h2>
          <div className="flex flex-wrap items-center gap-3">
            {!freeDesign && <PlayerStats />}
            {!fullScreen && <button type="button" onClick={() => setWide((previous) => !previous)} aria-pressed={wide} className={`${action} ${secondary}`}>{wide ? "Standard width" : "Fit screen width"}</button>}
            <button type="button" onClick={() => void toggleFullScreen()} aria-pressed={Boolean(fullScreen)} className={`${action} ${secondary}`}>{fullScreen ? "Exit full screen" : "Full screen"}</button>
          </div>
        </div>
          <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-line pt-4">
            {!clock ? (
              <>
                <label className="grid min-w-36 flex-1 gap-1.5 text-sm font-bold sm:flex-none">
                  Timer mode
                  <select value={mode} onChange={(event) => setMode(event.target.value as TimerMode)} className={selectStyle}>
                    {Object.entries(timerModes).map(([key, entry]) => <option key={key} value={key}>{entry.label}</option>)}
                  </select>
                </label>
                {mode === "custom" && (
                  <label className="grid flex-1 gap-1.5 text-sm font-bold sm:flex-none">
                    Time limit
                    <input type="number" min={1} max={180} step={1} value={custom} onChange={(event) => setCustom(event.target.value)} className={selectStyle} aria-describedby="forge-timer-range" />
                    <span id="forge-timer-range" className="text-xs font-medium text-subtle">1–180 minutes</span>
                  </label>
                )}
                <button type="button" onClick={begin} disabled={mode === "custom" && !validMinutes} className={`${action} ${primary} disabled:opacity-50`}>{freeDesign ? "Start timer" : "Start Build"}</button>
              </>
            ) : (
              <>
                <p className="font-mono text-2xl font-bold tabular-nums text-ink" aria-label={remaining === null ? "Elapsed time" : "Time remaining"}>
                  {renderTime(remaining ?? elapsed, remaining !== null)}
                </p>
                <p className="self-center text-sm font-semibold text-subtle">{timerModes[mode].label} {remaining === null ? "· elapsed" : "· remaining"}</p>
                {canPause && <button type="button" onClick={() => setClock(togglePause(clock, Date.now(), mode))} className={`${action} ${secondary}`}>
                  {isPaused ? "Resume" : mode === "exam" ? "Pause (−10 s)" : "Pause"}
                </button>}
                {(freeDesign || finish || timedOut) && <button type="button" onClick={() => { setClock(null); setFinish(null); }} className={`${action} ${secondary}`}>{freeDesign ? "Reset timer" : "New attempt"}</button>}
              </>
            )}
            {hasBadge && <p className="self-center text-sm font-bold text-brand-strong">{badge}</p>}
          </div>
        {!freeDesign && !clock && <p className="mt-3 text-sm text-subtle">{timerModes[mode].note} {mode !== "relaxed" && mode !== "custom" ? `${recommendedMinutes} minutes for this mission.` : ""}</p>}
        {isPaused && <p role="status" className="mt-3 font-semibold text-ink">Build paused. Resume to use the workbench.</p>}
        {timedOut && !finish && <p role="status" className="mt-3 font-semibold text-ink">Time expired. Your work is saved and you can keep debugging.</p>}
      </section>

      {finish && (
        <section aria-labelledby="win-heading" className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-tile-sky bg-tile-sky/35 p-4 sm:p-5">
          <div role="status">
            <h2 id="win-heading" className="text-lg font-black text-ink">Mission complete</h2>
            <p className="mt-1 text-sm text-ink-2">{finish.text}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {kit && <Link href={kit.path} className={`${action} ${primary}`}>{kit.title}</Link>}
            {relatedRecipe && <Link href={relatedRecipe.path} className={`${action} ${secondary}`}>{relatedRecipe.title}</Link>}
          </div>
        </section>
      )}

      <div hidden={isPaused || (!clock && !freeDesign)}>
        <SessionWorkbench
          missionId={missionId}
          projectId={projectId}
          onSuccess={onSuccess}
          hintsRemaining={mode === "exam" ? hints : undefined}
          onHint={mode === "exam" ? useExamHint : undefined}
        />
      </div>
      {!clock && !freeDesign && <p className="rounded-xl border border-dashed border-line p-4 text-center text-sm text-subtle">Select a timer mode and press Start Build to open the mission.</p>}
    </div>
  );
}
