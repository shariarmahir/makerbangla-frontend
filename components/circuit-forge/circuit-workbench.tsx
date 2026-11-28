
"use client";

import Image from "next/image";
import Link from "next/link";
import { Cable, Check, Crosshair, Download, Hand, Lightbulb, MousePointer2, Play, Redo2, RotateCcw, RotateCw, StepForward, StopCircle, Trash2, Undo2, ZoomIn } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent } from "react";
import {
  checkCircuit, connectWire, emptyCircuit, flipPart, getMission, isLogicIC, movePart, partKinds, partPins, parts, placePart,
  removePart, removeWire, setPartValue, type Circuit, type HoleId, type PartKind, type PartPlacement,
} from "@/lib/circuit-forge/model";
import { formatResistance, resistorValues } from "@/lib/circuit-forge/resistors";
import { Breadboard, ConnectedHoles, holesOnConductor, isHole } from "./breadboard";
import { PartModel } from "./part-model";
import { MissionPanel, TestPanel, type Evaluation, type RunState } from "./test-station";
import { createWorkbenchStore } from "./workbench-store";
import styles from "./workbench.module.css";

type Tool = "place" | "wire" | "probe" | "move";
type DragItem = { kind: PartKind; placement?: PartPlacement };
type Ghost = DragItem & { x: number; y: number };
type Display = { state: RunState; note: string; reading?: Evaluation; frame: number };

const tools = [
  { mode: "place", label: "Place", icon: MousePointer2 },
  { mode: "wire", label: "Wire", icon: Cable },
  { mode: "probe", label: "Probe", icon: Crosshair },
] as const;
const initialDisplay: Display = { state: "idle", frame: 0, note: "Pick a part to start building, or check the starter circuit." };
const partImages: Partial<Record<PartKind, string>> = {
  battery: "/images/learning/circuit-battery.webp",
  led: "/images/learning/circuit-led.webp",
  resistor220: "/images/learning/circuit-resistor220.webp",
  resistor10k: "/images/learning/circuit-resistor220.webp",
  resistorCustom: "/images/learning/circuit-resistor220.webp",
  photoresistor: "/images/learning/circuit-photoresistor.webp",
  switch: "/images/learning/circuit-switch.webp",
};

function PartPreview({ kind }: { kind: PartKind }) {
  const image = partImages[kind];
  return image ? (
    <span className={styles.inventoryImage}>
      <Image src={image} width={56} height={56} draggable={false} alt="" className="size-10 object-contain sm:size-12" />
    </span>
  ) : <PartModel kind={kind} />;
}

function PartsLibrary({ kinds, onSelect }: { kinds: PartKind[]; onSelect: (kind: PartKind) => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const categories = Array.from(new Set(kinds.map((kind) => parts[kind].category)));
  const matches = kinds.filter((kind) => {
    const part = parts[kind];
    return (!category || part.category === category) &&
      `${part.name} ${part.value} ${part.category}`.toLowerCase().includes(query.trim().toLowerCase());
  });

  return (
    <>
      <button type="button" onClick={() => dialogRef.current?.showModal()} className={styles.action}>Parts library</button>
      <dialog ref={dialogRef} aria-labelledby="forge-library-title" className="m-auto max-h-[85dvh] w-[min(42rem,calc(100%-1.5rem))] overflow-y-auto rounded-2xl border border-[#456180] bg-[#162a41] p-4 text-white shadow-2xl backdrop:bg-black/65 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h3 id="forge-library-title" className="text-xl font-black">Parts library</h3>
          <button type="button" className={styles.action} onClick={() => dialogRef.current?.close()}>Close</button>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-bold">Search parts
            <input value={query} onChange={(event) => setQuery(event.target.value)} type="search" className="min-h-11 min-w-0 rounded-lg border border-white/25 bg-[#112238] px-3" />
          </label>
          <label className="grid gap-1 text-sm font-bold">Part category
            <select value={category} onChange={(event) => setCategory(event.target.value)} className="min-h-11 min-w-0 rounded-lg border border-white/25 bg-[#112238] px-3">
              <option value="">All categories</option>
              {categories.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
        </div>
        {matches.length ? (
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {matches.map((kind) => (
              <li key={kind}><button type="button" className={styles.partButton} onClick={() => {
                onSelect(kind);
                dialogRef.current?.close();
              }}>
                <span className="grid w-12 shrink-0 place-items-center"><PartPreview kind={kind} /></span>
                <span><strong className="block text-sm">{parts[kind].name}</strong><span className={`text-xs ${styles.muted}`}>{parts[kind].value}</span></span>
              </button></li>
            ))}
          </ul>
        ) : <p className="mt-4 text-sm">No matching parts.</p>}
      </dialog>
    </>
  );
}

export type CircuitWorkbenchProps = {
  missionId: string;
  projectId?: string;
  onSuccess?: (missionId: string) => void;
  hintsRemaining?: number;
  onHint?: () => void;
};

export function CircuitWorkbench(props: CircuitWorkbenchProps) {
  return <WorkbenchSession key={props.projectId ?? props.missionId} {...props} />;
}

function ResistancePicker({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const matches = resistorValues.filter((ohms) => {
    const label = formatResistance(ohms).toLowerCase();
    return label.includes(term) || String(ohms).includes(term);
  });
  const shown = matches.slice(0, 36);
  const options = shown.includes(value) ? shown : [value, ...shown];
  return (
    <div className="mt-3 grid gap-2 text-sm">
      <label className="grid gap-1 font-semibold">Find a resistor value
        <input value={query} maxLength={16} onChange={(event) => setQuery(event.target.value)} placeholder="e.g. 4.99 k" className="h-10 w-full rounded-lg border border-white/20 bg-[#122238] px-2.5" />
      </label>
      <label className="grid gap-1 font-semibold">Resistance
        <select value={value} onChange={(event) => onChange(Number(event.target.value))} className="h-10 w-full rounded-lg border border-white/20 bg-[#122238] px-2.5">
          {options.map((ohms) => <option key={ohms} value={ohms}>{formatResistance(ohms)}</option>)}
        </select>
      </label>
      <p className={styles.muted}>{matches.length} matching values{matches.length > shown.length ? " · narrow your search" : ""}</p>
    </div>
  );
}

function downloadParts(circuit: Circuit) {
  const quantities = new Map<string, number>();
  for (const { kind, setting } of circuit.parts) {
    const part = parts[kind];
    const label = kind === "resistorCustom" ? `${formatResistance(setting ?? 1_000)} precision resistor` :
      `${part.name} · ${part.value}${part.sku ? ` · Makerbangla ${part.sku}` : ""}`;
    quantities.set(label, (quantities.get(label) ?? 0) + 1);
  }
  const text = [
    "CircuitForge Bill of Materials",
    "1× Solderless breadboard",
    ...Array.from(quantities, ([label, amount]) => `${amount}× ${label}`),
    ...(circuit.wires.length ? [`${circuit.wires.length}× Jumper wires`] : []),
  ].join("\n");
  const href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = href;
  link.download = "circuitforge-parts.txt";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(href), 1000);
}

function WorkbenchSession({ missionId, projectId, onSuccess, hintsRemaining, onHint }: CircuitWorkbenchProps) {
  const mission = getMission(missionId);
  const starter = mission?.starter ?? emptyCircuit;
  const [store] = useState(() => createWorkbenchStore(missionId, starter, projectId));
  const { circuit, past, future } = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  const [tool, setTool] = useState<Tool>("place");
  const [partKind, setPartKind] = useState<PartKind>();
  const [ohms, setOhms] = useState(1_000);
  const [selectedId, setSelectedId] = useState<string>();
  const [wireStart, setWireStart] = useState<HoleId>();
  const [probe, setProbe] = useState<HoleId>();
  const [hoverHole, setHoverHole] = useState<HoleId>();
  const [display, setDisplay] = useState<Display>(initialDisplay);
  const [note, setNote] = useState("");
  const [switchClosed, setSwitchClosed] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [contrast, setContrast] = useState(false);
  const [largeType, setLargeType] = useState(false);
  const [hintsShown, setHintsShown] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [ghost, setGhost] = useState<Ghost>();
  const dragController = useRef<AbortController | null>(null);
  const consumeClick = useRef(false);
  const selectedPart = circuit.parts.find(({ id }) => id === selectedId);
  const infoKind = selectedPart?.kind ?? partKind;
  const info = infoKind ? parts[infoKind] : undefined;
  const inventory = new Map<PartKind, number>();
  for (const kind of mission?.inventory ?? partKinds) inventory.set(kind, (inventory.get(kind) ?? 0) + 1);
  const used = new Map<PartKind, number>();
  for (const { kind } of circuit.parts) used.set(kind, (used.get(kind) ?? 0) + 1);
  const monitored = display.state === "running" || display.state === "step";
  const energized = monitored && display.reading?.ok === true;
  const drawer = [...inventory.keys()].filter((kind, index) => mission || index < 5 || kind === partKind || kind === selectedPart?.kind);
  const wiringStatus = display.reading ? display.reading.ok ? "pass" : "fault" : "unchecked";
  const highlightHole = wireStart ?? (tool === "probe" ? probe : hoverHole);
  const highlighted = highlightHole ? holesOnConductor(highlightHole) : new Set<HoleId>();
  const activeParts = new Set(energized ? display.reading?.outputs.filter(({ active }) => active).map(({ id }) => id) : []);
  const usesSwitch = circuit.parts.some(({ kind }) => kind === "switch" || kind === "button");

  useEffect(() => () => { dragController.current?.abort(); }, []);

  function stopEditing(note: string) {
    setDisplay({ state: "idle", frame: 0, note });
  }

  function change(edit: (previous: Circuit) => Circuit, success: string, failure: string) {
    if (store.change(edit)) {
      setNote(success);
      stopEditing("Circuit updated. Check the connections or run a new test.");
      return true;
    }
    setNote(failure);
    return false;
  }

  function switchTool(next: Tool) {
    setTool(next);
    setWireStart(undefined);
    setHoverHole(undefined);
    setNote("");
  }

  function choosePart(kind: PartKind) {
    if (consumeClick.current) return;
    setPartKind(kind);
    setSelectedId(undefined);
    switchTool("place");
  }

  function inspectPart(part: PartPlacement) {
    if (consumeClick.current) return;
    setSelectedId(part.id);
    setPartKind(undefined);
    setNote(`Inspecting ${parts[part.kind].name} at ${part.anchor}.`);
  }

  function drop(item: DragItem, hole: HoleId) {
    const label = parts[item.kind].name;
    if (mission && !item.placement && (used.get(item.kind) ?? 0) >= (inventory.get(item.kind) ?? 0)) {
      setNote(`All ${label.toLowerCase()} parts are on the board. Select an existing one to move it.`);
      return;
    }
    const moved = change(
      (previous) => item.placement ? movePart(previous, item.placement.id, hole) : placePart(previous, item.kind, hole, false, item.kind === "resistorCustom" ? ohms : undefined),
      `${label} ${item.placement ? "moved to" : "placed at"} ${hole}.`,
      isLogicIC(item.kind) ? "An IC needs seven free columns across rows B and C. Start at B1–B4." : "This position needs two unoccupied holes on the same lettered row.",
    );
    if (!moved) return;
    setSelectedId(item.placement?.id);
    setPartKind(item.kind);
    setTool("place");
    setWireStart(undefined);
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>, item: DragItem) {
    if (!event.isPrimary || event.button !== 0) return;
    dragController.current?.abort();
    const controller = new AbortController();
    dragController.current = controller;
    const { clientX: startX, clientY: startY, pointerId } = event;
    let dragging = false;
    const hitHole = (x: number, y: number) => {
      const element = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-forge-hole]");
      const id = element?.dataset.forgeHole;
      return isHole(id) ? id : undefined;
    };

    function move(pointer: globalThis.PointerEvent) {
      if (pointer.pointerId !== pointerId) return;
      const { clientX: x, clientY: y } = pointer;
      if (!dragging && Math.hypot(x - startX, y - startY) < 7) return;
      dragging = true;
      setGhost({ ...item, x, y });
      setHoverHole(hitHole(x, y));
    }

    function finish(pointer: globalThis.PointerEvent) {
      if (pointer.pointerId !== pointerId) return;
      controller.abort();
      setGhost(undefined);
      setHoverHole(undefined);
      if (!dragging) return;
      if (pointer.type === "pointerup") {
        const anchor = hitHole(pointer.clientX, pointer.clientY);
        if (anchor) drop(item, anchor);
      }
      consumeClick.current = true;
      window.setTimeout(() => { consumeClick.current = false; }, 50);
    }

    window.addEventListener("pointermove", move, { signal: controller.signal });
    window.addEventListener("pointerup", finish, { signal: controller.signal });
    window.addEventListener("pointercancel", finish, { signal: controller.signal });
  }

  function selectHole(hole: HoleId) {
    setHoverHole(hole);
    if (tool === "probe") {
      setProbe(hole);
      setNote(`Probe attached to ${hole}. Run the circuit to read voltage.`);
      return;
    }
    if (tool === "wire") {
      if (!wireStart || wireStart === hole) {
        setWireStart(wireStart ? undefined : hole);
        setNote(wireStart ? "Wire start cleared." : `Wire starts at ${hole}. Select a second hole.`);
        return;
      }
      const connected = change(
        (previous) => connectWire(previous, wireStart, hole),
        `Connected ${wireStart} to ${hole}.`,
        "Choose separate conductors and avoid repeating an existing jumper.",
      );
      if (connected) setWireStart(undefined);
      return;
    }
    if (tool === "move" && selectedPart) {
      drop({ kind: selectedPart.kind, placement: selectedPart }, hole);
      return;
    }
    if (partKind) {
      drop({ kind: partKind }, hole);
      return;
    }
    setNote("Select a component from the parts drawer to place it here.");
  }

  function reportIfSolved(result: Evaluation, active: boolean) {
    if (mission && active && result.solved) onSuccess?.(mission.id);
  }

  function evaluate(state: Exclude<RunState, "idle">) {
    const result = checkCircuit(circuit, mission?.id, switchClosed);
    if (state !== "check" && !result.solved) setAttempts(attempts + 1);
    const frame = state === "step" ? display.frame + 1 : 0;
    let note = "DC circuit running.";
    if (state === "check") note = "Wiring check complete.";
    else if (!result.ok) note = "Run blocked. Review the diagnostic estimates and fix the errors below.";
    else if (state === "step") note = `Captured DC reading ${frame}.`;
    setDisplay({
      state,
      reading: result,
      frame,
      note,
    });
    if (state !== "check") reportIfSolved(result, !usesSwitch || switchClosed);
  }

  function toggleInput() {
    const closed = !switchClosed;
    setSwitchClosed(closed);
    if (display.state !== "running") return;
    const result = checkCircuit(circuit, mission?.id, closed);
    const note = result.ok
      ? `${closed ? "Input closed" : "Input opened"}. Measurements updated.`
      : "Run blocked. Review the diagnostic estimates and fix the errors below.";
    setDisplay({ ...display, reading: result, note });
    reportIfSolved(result, closed);
  }

  function undoEdit() {
    store.undo();
    stopEditing("Last edit undone.");
    setWireStart(undefined);
  }

  function redoEdit() {
    store.redo();
    stopEditing("Edit reapplied.");
    setWireStart(undefined);
  }

  function keyAction(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") {
      setWireStart(undefined);
      setSelectedId(undefined);
      setPartKind(undefined);
      switchTool("place");
    }
    if (!(event.ctrlKey || event.metaKey) || event.target instanceof HTMLInputElement) return;
    const key = event.key.toLowerCase();
    if (key === "z" || key === "y") {
      event.preventDefault();
      if (key === "y" || event.shiftKey) redoEdit();
      else undoEdit();
    }
  }

  function getHint() {
    if (!mission || hintsShown >= mission.hints.length || hintsRemaining === 0) return;
    setHintsShown(hintsShown + 1);
    onHint?.();
  }

  const toolInstruction = tool === "wire"
    ? wireStart ? `Wire starts at ${wireStart}. Pick its destination.` : "Select two holes to connect them with a jumper."
    : tool === "probe" ? "Select a hole to read its voltage on the DC meter."
    : tool === "move" ? "Select the first hole of the component’s new position."
    : partKind ? isLogicIC(partKind) ? "Choose B1–B4 to place the IC across the centre gap." :
      `Select two adjoining free holes by choosing the left hole for your ${parts[partKind].name.toLowerCase()}.`
    : "Choose a part in the drawer. Tap a hole or drag the part onto it.";

  return (
    <section aria-label="CircuitForge workbench" className={styles.workbench} data-large-type={largeType} onKeyDown={keyAction}>
      <div className={styles.layout}>
        <div className={styles.missionColumn}>
          <MissionPanel mission={mission} attempts={attempts} hintsShown={hintsShown} hintsRemaining={hintsRemaining} onHint={getHint} />
        </div>

        <section aria-labelledby="forge-parts" className={`${styles.panel} ${styles.partsPanel}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="forge-parts" className="text-lg font-extrabold">Parts drawer</h2>
            <PartsLibrary kinds={[...inventory.keys()]} onSelect={choosePart} />
          </div>
          <p className={`mt-1 text-sm ${styles.muted}`}>Select a component to see its pins and place it.</p>
          <div className={`mt-3 grid grid-cols-2 gap-2 ${styles.partsList}`}>
            {drawer.map((kind) => {
              const part = parts[kind];
              const quantity = inventory.get(kind) ?? 0;
              const remaining = Math.max(0, quantity - (used.get(kind) ?? 0));
              return (
                <button key={kind} type="button" aria-pressed={partKind === kind && tool === "place" && !selectedPart} className={styles.partButton} onClick={() => choosePart(kind)} onPointerDown={(event) => startDrag(event, { kind })}>
                  <span className="grid w-12 shrink-0 place-items-center"><PartPreview kind={kind} /></span>
                  <span className="min-w-0">
                    <b className="block text-sm leading-tight">{part.name}</b>
                    <span className={`mt-1 block text-xs leading-tight ${styles.muted}`}>{part.value}</span>
                    {mission && <span className={`mt-1 block text-xs leading-tight ${styles.muted}`}>{remaining ? `${remaining} left` : "On the board"}</span>}
                  </span>
                </button>
              );
            })}
          </div>
          {info && infoKind && (
            <section aria-label="Component details" className="mt-4 rounded-xl border border-[#48637e] bg-[#20374f] p-3">
              <h3 className="font-extrabold">{info.name}</h3>
              <p className={`mt-1 text-sm ${styles.muted}`}>{info.description}</p>
              {infoKind === "resistorCustom" && (
                <ResistancePicker value={selectedPart ? selectedPart.setting ?? 1_000 : ohms} onChange={(value) => {
                  if (selectedPart) {
                    change((previous) => setPartValue(previous, selectedPart.id, value), "Resistance updated.", "Choose a different resistance.");
                  } else {
                    setOhms(value);
                  }
                }} />
              )}
              <dl className="mt-2 grid grid-cols-2 gap-2 text-sm">
                {info.pins.map((pin, index) => (
                  <div key={index}><dt className={styles.label}>Pin {index + 1}{selectedPart ? ` · ${partPins(selectedPart)[index]}` : ""}</dt><dd>{pin}</dd></div>
                ))}
              </dl>
              {selectedPart && (
                <div className="mt-3">
                  {(infoKind === "potentiometer" || infoKind === "photoresistor") && (
                    <label className="mb-3 grid gap-1 text-sm font-semibold">
                      {infoKind === "photoresistor" ? "Light level" : "Adjustment"} · {selectedPart.setting ?? (infoKind === "photoresistor" ? 75 : 50)}%
                      <input type="range" min="0" max="100" value={selectedPart.setting ?? (infoKind === "photoresistor" ? 75 : 50)} onChange={(event) => {
                        const value = Number(event.currentTarget.value);
                        if (change((previous) => setPartValue(previous, selectedPart.id, value), "Resistance adjusted.", "Choose a different value.") && display.state === "running") {
                          const reading = checkCircuit(store.getSnapshot().circuit, mission?.id, switchClosed);
                          setDisplay({ ...display, reading, note: "Updated the live readings." });
                          reportIfSolved(reading, !usesSwitch || switchClosed);
                        }
                      }} />
                    </label>
                  )}
                  <div className="flex flex-wrap gap-1.5">
                    <button type="button" className={styles.action} onClick={() => switchTool("move")}><Hand aria-hidden className="size-4" /> Move</button>
                    <button type="button" className={styles.action} onClick={() => change((previous) => flipPart(previous, selectedPart.id), "Pin orientation reversed.", "Select a component to reverse.")}><RotateCw aria-hidden className="size-4" /> Rotate</button>
                    <button type="button" className={styles.action} onClick={() => {
                      if (change((previous) => removePart(previous, selectedPart.id), "Component removed.", "Select a component to remove.")) setSelectedId(undefined);
                    }}><Trash2 aria-hidden className="size-4" /> Remove</button>
                  </div>
                </div>
              )}
              {info.productSlug && <Link className="mt-2 inline-flex min-h-11 items-center text-sm font-bold text-[#ace7ff] underline underline-offset-4" href={`/products/${info.productSlug}`}>Find this part in the store</Link>}
            </section>
          )}
        </section>

        <section aria-labelledby="forge-board" className={`min-w-0 ${styles.bench} ${styles.benchColumn}`}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 id="forge-board" className="text-lg font-extrabold">Breadboard</h2>
            <button className={styles.action} type="button" aria-pressed={zoomed} onClick={() => setZoomed(!zoomed)}><ZoomIn className="size-4" aria-hidden /> {zoomed ? "Zoom out" : "Zoom in"}</button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Workbench tools">
            {tools.map(({ mode, label, icon: Icon }) => (
              <button key={mode} type="button" className={styles.action} aria-pressed={tool === mode} onClick={() => switchTool(mode)}><Icon className="size-4" aria-hidden /> {label}</button>
            ))}
            <button className={styles.action} type="button" onClick={undoEdit} disabled={!past.length} title="Undo (Ctrl+Z)" aria-label="Undo"><Undo2 className="size-4" aria-hidden /></button>
            <button className={styles.action} type="button" onClick={redoEdit} disabled={!future.length} title="Redo (Ctrl+Shift+Z)" aria-label="Redo"><Redo2 className="size-4" aria-hidden /></button>
          </div>
          <p className={`mt-2 min-h-10 ${largeType ? "text-base" : "text-sm"} ${styles.muted}`}>{toolInstruction}</p>
          <Breadboard
            circuit={circuit} tool={tool} zoomed={zoomed} contrast={contrast} running={energized && display.state === "running"} switchClosed={switchClosed}
            highlighted={highlighted} startWire={wireStart} selectedPart={selectedId} activeParts={activeParts}
            readings={energized ? display.reading?.wireReadings : undefined}
            onHole={selectHole} onHoverHole={setHoverHole} onPart={inspectPart} onDragPart={(event, part) => startDrag(event, { kind: part.kind, placement: part })}
          />
          <div className={styles.holesLegend}>
            <span className={styles.key} data-role="power">Positive</span>
            <span className={styles.key} data-role="ground">Ground</span>
            <span className={styles.key}>Signal</span>
            <span className="font-mono">A–B and C–D are separate pairs</span>
          </div>
          {highlightHole && (tool === "probe" || tool === "wire") && <div className="mt-2"><ConnectedHoles hole={highlightHole} /></div>}
          <p className={`mt-2 min-h-6 text-sm ${styles.muted}`} role="status">{note}</p>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Circuit test controls">
            <button className={styles.action} data-primary="true" type="button" onClick={() => evaluate("running")}><Play className="size-4" aria-hidden /> Run</button>
            <button className={styles.action} type="button" disabled={!monitored} onClick={() => stopEditing("Test stopped. Your components are still on the board.")}><StopCircle className="size-4" aria-hidden /> Stop</button>
            <button className={styles.action} type="button" onClick={() => evaluate("step")}><StepForward className="size-4" aria-hidden /> Step</button>
            <button className={styles.action} type="button" onClick={() => evaluate("check")}><Check className="size-4" aria-hidden /> Check wiring</button>
            <button className={styles.action} type="button" onClick={() => {
              setDisplay({ state: "check", frame: 0, reading: checkCircuit(circuit, mission?.id, switchClosed), note: "Inspect the messages below and compare your wiring with the blueprint." });
              getHint();
            }}><Lightbulb className="size-4" aria-hidden /> Debug</button>
            <button className={styles.action} type="button" onClick={() => {
              change(() => starter, "Restored the starter layout. Undo to recover your edit.", "The starter layout is already on the board.");
              stopEditing("Test station reset. The starter layout is ready.");
              setSwitchClosed(false);
              setSelectedId(undefined);
              setPartKind(undefined);
              setWireStart(undefined);
              setProbe(undefined);
              setTool("place");
            }}><RotateCcw className="size-4" aria-hidden /> Reset</button>
            {usesSwitch && (
              <button className={styles.action} type="button" aria-pressed={switchClosed} onClick={toggleInput}>{switchClosed ? "Input closed" : "Input open"}</button>
            )}
          </div>
          <p role="status" data-forge-wiring={wiringStatus} className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#122238] px-3 py-2 text-xs font-bold text-white">
            <span aria-hidden className={styles.wiringLamp} data-status={wiringStatus} />
            {wiringStatus === "pass" ? "Wiring passed" : wiringStatus === "fault" ? "Wiring fault · see test station" : "Wiring not checked"}
          </p>
          {circuit.wires.length > 0 && (
            <details className="mt-3 rounded-lg border border-[#627c95] px-3">
              <summary className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-bold"><Cable className="size-4" aria-hidden /> Wires on this board · {circuit.wires.length}</summary>
              <ul className="mb-2 space-y-1">
                {circuit.wires.map((wire) => {
                  const reading = energized ? display.reading?.wireReadings[wire.id] : undefined;
                  return <li key={wire.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-[#627c95] py-1 last:border-b-0"><span className="font-mono text-sm">{wire.from} to {wire.to}{reading?.voltage != null ? ` · ${reading.voltage.toFixed(2)} V · ${Math.abs(reading.currentMa).toFixed(2)} mA` : ""}</span><button type="button" className={styles.action} aria-label={`Remove wire from ${wire.from} to ${wire.to}`} onClick={() => change((previous) => removeWire(previous, wire.id), `Wire ${wire.from} to ${wire.to} removed.`, "This wire has already been removed.")}><Trash2 className="size-4" aria-hidden /></button></li>;
                })}
              </ul>
            </details>
          )}
          <div className="mt-3 flex flex-wrap gap-1.5">
            <button className={styles.action} type="button" aria-pressed={contrast} onClick={() => setContrast(!contrast)}>Wire patterns</button>
            <button className={styles.action} type="button" aria-pressed={largeType} onClick={() => setLargeType(!largeType)}>Larger text</button>
            <button className={styles.action} type="button" disabled={!circuit.parts.length} onClick={() => downloadParts(circuit)}><Download className="size-4" aria-hidden /> Parts list</button>
          </div>
        </section>
      </div>

      <TestPanel state={display.state} reading={display.reading} probe={probe} frame={display.frame} stationNote={display.note} largeType={largeType} />
      {ghost && <span aria-hidden className={styles.dragGhost} style={{ left: ghost.x, top: ghost.y }}><PartModel kind={ghost.kind} flipped={ghost.placement?.flipped} /></span>}
    </section>
  );
}

