
import { Activity, CircleHelp, Lightbulb, Terminal, Zap } from "lucide-react";
import { parts, type HoleId, type checkCircuit, type getMission } from "@/lib/circuit-forge/model";
import { PartModel } from "./part-model";
import styles from "./workbench.module.css";

export type Evaluation = ReturnType<typeof checkCircuit>;
export type RunState = "idle" | "check" | "running" | "step";

type Mission = NonNullable<ReturnType<typeof getMission>>;

export function MissionPanel({ mission, attempts, hintsShown, hintsRemaining, onHint }: {
  mission: Mission | undefined;
  attempts: number;
  hintsShown: number;
  hintsRemaining?: number;
  onHint: () => void;
}) {
  return (
    <section aria-labelledby="forge-objective" className={styles.panel}>
      <h2 id="forge-objective" className="sr-only">Build instructions</h2>
      <ol className={`list-decimal space-y-1.5 pl-[1.15rem] text-sm ${styles.muted}`}>
        <li>Pick a part and select an open breadboard hole.</li>
        <li>Switch to <b className="text-white">Wire</b> and join two holes.</li>
        <li>Close the switch if the circuit uses one, then press <b className="text-white">Run</b>.</li>
      </ol>
      {mission && (
        <>
          <details className="mt-4 rounded-xl border border-[#39516e] px-3">
            <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-bold"><Activity className="size-4 shrink-0 text-[#ffd85a]" aria-hidden /> Circuit blueprint</summary>
            <div className={`mb-3 ${styles.blueprint}`}>
              {mission.id === "light-the-led" && (
                <ol aria-label="Series circuit: battery, switch, current-limiting resistor, LED" className={styles.seriesSchematic}>
                  <li><PartModel kind="battery" /><span>4.5 V</span></li>
                  <li><PartModel kind="switch" /><span>Switch</span></li>
                  <li><PartModel kind="resistor220" /><span>220 Ω</span></li>
                  <li><PartModel kind="led" /><span>LED</span></li>
                </ol>
              )}
              <ul aria-label="Circuit blueprint connections" className="grid gap-2">
                {mission.schematic.map((step, index) => <li className="border-b border-[#426786] pb-1.5 font-mono text-xs font-semibold last:border-b-0 last:pb-0" key={`${step}-${index}`}>{step}</li>)}
              </ul>
            </div>
          </details>
          <div className="mt-3">
            <button type="button" className={styles.action} disabled={hintsShown >= mission.hints.length || hintsRemaining === 0} onClick={onHint}>
              <Lightbulb className="size-4" aria-hidden /> {hintsShown ? "Next hint" : "Get a hint"}
            </button>
            {!!hintsShown && (
              <ul className={`mt-2 list-disc space-y-1 pl-[1.15rem] text-sm ${styles.muted}`} aria-live="polite">
                {mission.hints.slice(0, hintsShown).map((hint) => <li key={hint}>{hint}</li>)}
              </ul>
            )}
          </div>
          {attempts >= 3 && hintsRemaining === undefined && (
            <details className="mt-3 rounded-xl border border-[#39516e] px-3 text-sm">
              <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-bold"><CircleHelp className="size-4 text-[#ffd85a]" aria-hidden /> View a working layout</summary>
              <ul className="mb-2 space-y-1">
                {mission.solution.parts.map((part) => <li key={part.id}>{parts[part.kind].name} at {part.anchor}{part.flipped ? ", flipped" : ""}</li>)}
              </ul>
              <ul className={`mb-3 font-mono ${styles.muted}`}>
                {mission.solution.wires.map((wire) => <li key={wire.id}>Wire {wire.from} to {wire.to}</li>)}
              </ul>
            </details>
          )}
        </>
      )}
    </section>
  );
}

function numberText(value: number | null | undefined, digits: number) {
  return value == null ? "—" : value.toFixed(digits);
}

const logStyles = {
  system: "text-[#bcd6f1]",
  power: "text-[#ffdc79]",
  error: "text-[#ffa6b6]",
  warning: "text-[#ffcd9c]",
  output: "text-[#84edbe]",
  signal: "text-[#9fdcf4]",
};

export function TestPanel({ state, reading, probe, stationNote, frame, largeType }: {
  state: RunState;
  reading?: Evaluation;
  probe?: HoleId;
  stationNote: string;
  frame: number;
  largeType: boolean;
}) {
  const running = state === "running" && reading?.ok === true;
  const testActive = state === "running" || state === "step";
  const monitored = testActive && reading?.ok === true;
  const output = reading?.outputs[0];
  return (
    <section aria-labelledby="forge-testing" className={`mt-3 ${styles.panel}`}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="forge-testing" className="flex items-center gap-2 text-lg font-extrabold"><Terminal className="size-5 text-[#ffd85a]" aria-hidden /> Test station</h2>
        <p className="flex items-center gap-2 text-sm font-semibold"><span aria-hidden className={styles.readyMark} data-running={running} />{testActive && !monitored ? "Blocked" : running ? "Running" : state === "step" ? `Frame ${frame}` : state === "check" ? "Wiring check" : "Standby"}</p>
      </div>
      <div className="grid gap-3 lg:grid-cols-[.9fr_1.35fr]">
        <section aria-label="DC meter" className={styles.monitor}>
          <h3 className="flex items-center gap-2 font-bold"><Zap className="size-4 text-[#ffd85a]" aria-hidden /> DC meter</h3>
          <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2 font-mono tabular-nums sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
            <div><dt className={styles.label}>Supply</dt><dd className="font-bold text-[#ade1f6]">{numberText(monitored ? reading?.voltage : null, 2)} V</dd></div>
            <div><dt className={styles.label}>Current</dt><dd className="font-bold text-[#ffdc79]">{numberText(monitored ? reading?.currentMa : null, 2)} mA</dd></div>
            <div><dt title="Effective circuit load at its operating point" className={styles.label}>Load</dt><dd className="font-bold text-[#d1dfef]">{numberText(monitored ? reading?.resistanceOhm : null, 0)} Ω</dd></div>
            {probe && (
              <div><dt className={styles.label}>Probe {probe}</dt><dd className="font-bold text-[#ade1f6]">{numberText(monitored ? reading?.holeVoltages[probe] : null, 2)} V</dd></div>
            )}
          </dl>
          {monitored && output && (
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#39516e] pt-2 text-sm">
              <Activity className="size-4 text-[#84edbe]" aria-hidden />
              <span className="font-semibold">{output.name} {output.active ? "ON" : "OFF"}</span>
              <span className={styles.muted}>{numberText(output.voltage, 2)} V across output</span>
            </div>
          )}
        </section>
        <section aria-label="Circuit terminal" className={styles.monitor}>
          <h3 className="font-bold">Terminal log</h3>
          <div aria-live="polite" aria-atomic="false" className={`mt-2 max-h-44 overflow-auto font-mono leading-relaxed ${largeType ? "text-base" : "text-sm"}`}>
            <p className={logStyles.system}>[SYSTEM] {stationNote}</p>
            {reading?.logs.map((log, index) => (
              <p key={`${log.text}-${index}`} className={logStyles[log.type]}>[{log.type.toUpperCase()}] {log.text}</p>
            ))}
          </div>
        </section>
      </div>
    </section>
  );
}

