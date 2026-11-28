"use client";

import { BatteryCharging, Cable, Lightbulb, Microchip, Play, RotateCcw, RotateCw, ToggleRight } from "lucide-react";
import { useState } from "react";
import { checkCube, cubeModules, directions, initialCube, openPorts, rotateTile, swapTiles, type Cube, type ModuleId } from "@/lib/circuit-forge/cube";
import { awardMission } from "@/lib/circuit-forge/session";
import { cn } from "@/lib/utils";

const icons = { power: BatteryCharging, trace: Cable, input: ToggleRight, relay: Cable, logic: Microchip, output: Lightbulb } satisfies Record<ModuleId, typeof Microchip>;
const portPositions = [
  "top-1 left-1/2 -translate-x-1/2",
  "top-1/2 right-1 -translate-y-1/2",
  "bottom-1 left-1/2 -translate-x-1/2",
  "top-1/2 left-1 -translate-y-1/2",
] as const;
const cellNames = ["A1", "A2", "A3", "B1", "B2", "B3", "C1", "C2", "C3"];
const action = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3.5 text-sm font-bold";

export function CircuitCube() {
  const [board, setBoard] = useState<Cube>(initialCube);
  const [selected, setSelected] = useState<number | null>(null);
  const [inputHigh, setInputHigh] = useState(true);
  const [tested, setTested] = useState(false);
  const [rewarded, setRewarded] = useState(false);
  const result = tested ? checkCube(board, inputHigh) : null;

  function select(index: number) {
    if (selected === null) {
      if (board[index]) setSelected(index);
      return;
    }
    if (selected !== index) {
      setBoard(swapTiles(board, selected, index));
      setTested(false);
    }
    setSelected(null);
  }

  function check(nextInput: boolean) {
    setTested(true);
    if (checkCube(board, nextInput).output && awardMission("circuit-cube", { experience: 100, coins: 20 })) setRewarded(true);
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
      <section aria-label="Signal module board" className="min-w-0 rounded-[28px] border border-white/15 bg-ink p-3.5 text-white shadow-xl sm:p-6">
        <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
          {board.map((tile, index) => {
            const active = result?.output && result.path.includes(index);
            const Icon = tile ? icons[tile.id] : null;
            const ports = tile ? openPorts(tile) : [];
            return (
              <button
                key={cellNames[index]}
                type="button"
                aria-label={tile ? `${cellNames[index]}, ${cubeModules[tile.id].title}, ports ${ports.map((port) => directions[port]).join(" and ")}` : `${cellNames[index]}, empty`}
                aria-pressed={selected === index}
                onClick={() => select(index)}
                className={cn(
                  "relative isolate grid aspect-square min-w-0 place-content-center justify-items-center gap-1 rounded-[13px] border text-xs font-black transition-[background,box-shadow] sm:rounded-2xl sm:text-sm",
                  tile ? "border-white/25 bg-linear-to-br from-tile-navy to-tile-midnight text-tile-sky shadow-[0_5px_0_var(--color-tile-midnight),0_9px_12px_rgb(0_0_0/0.3)]" : "border-dashed border-white/25 bg-black/20 text-white/55 hover:border-white/50",
                  selected === index && "outline-2 outline-offset-2 outline-tile-yellow",
                  active && "from-brand-strong to-tile-navy text-tile-yellow ring-2 ring-tile-yellow/65",
                )}
              >
                {ports.map((port) => <span key={port} aria-hidden className={cn("absolute size-2 rounded-full border border-current bg-current shadow-[0_0_8px_currentColor] sm:size-3", portPositions[port], active && "motion-safe:animate-pulse")} />)}
                {tile && Icon ? <><Icon aria-hidden className="size-6 sm:size-9" /> {cubeModules[tile.id].symbol}</> : <span aria-hidden>{cellNames[index]}</span>}
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="cube-controls" className="self-start rounded-[28px] border border-line bg-white p-5 sm:p-7">
        <h2 id="cube-controls" className="text-xl font-black text-ink">Route a HIGH signal</h2>
        <p className="mt-2 text-base text-ink-2">Pass through power, input and logic in order to light the indicator. Match the port on each block to the port on its neighbour.</p>
        <p className="mt-3 text-sm text-subtle">Select a block, then rotate it or select another position to move or swap it.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" disabled={selected === null} onClick={() => {
            if (selected === null) return;
            setBoard(rotateTile(board, selected));
            setTested(false);
          }} className={cn(action, "border border-line bg-soft text-ink disabled:opacity-50")}>
            <RotateCw aria-hidden className="size-4" /> Rotate 90°
          </button>
          <button type="button" aria-pressed={inputHigh} onClick={() => {
            setInputHigh(!inputHigh);
            if (tested) check(!inputHigh);
          }} className={cn(action, "border border-line bg-soft text-ink")}>Input {inputHigh ? "HIGH" : "LOW"}</button>
          <button type="button" onClick={() => check(inputHigh)} className={cn(action, "bg-tile-yellow text-ink")}><Play aria-hidden className="size-4" /> Run signal</button>
          <button type="button" onClick={() => {
            setBoard(initialCube);
            setSelected(null);
            setTested(false);
          }} className={cn(action, "border border-line bg-white text-ink")}><RotateCcw aria-hidden className="size-4" /> Reset</button>
        </div>
        <div role="status" className="mt-5 rounded-xl bg-ink px-4 py-3 font-mono text-sm leading-relaxed text-white">
          {result === null ? "Ready. Run the signal to trace the active path." :
            result.output ? rewarded ? "Signal routed. Indicator ON. Circuit Cube badge earned · +100 XP · +20 coins." : "Signal routed. Indicator ON." :
              result.linked ? "Path linked. Input LOW · Indicator OFF." :
                `Signal stopped after ${result.reached} of 6 components. Check that adjacent ports face each other and logic precedes the indicator.`}
        </div>
      </section>
    </div>
  );
}
