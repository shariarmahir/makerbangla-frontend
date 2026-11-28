
import { useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { board, isLogicIC, partPins, parts, type Circuit, type HoleId, type PartPlacement, type Wire } from "@/lib/circuit-forge/model";
import { PartModel } from "./part-model";
import styles from "./workbench.module.css";

type Tool = "place" | "wire" | "probe" | "move";
type Reading = { voltage: number | null; currentMa: number; role: "power" | "ground" | "signal"; active: boolean };
type Point = { x: number; y: number };

const width = 400;
const height = 218;
const rowHeight = { P: 22, A: 49, B: 79, C: 139, D: 169, N: 196 };
const boardById = new Map(board.map((hole) => [hole.id, hole]));

function boardX(column: number) {
  return 44 + (column - 1) * 36.3;
}

function locate(id: HoleId): Point {
  const hole = boardById.get(id);
  return hole ? { x: boardX(hole.column), y: rowHeight[hole.row] } : { x: 0, y: 0 };
}

function position({ x, y }: Point): CSSProperties {
  return { left: `${(100 * x) / width}%`, top: `${(100 * y) / height}%` };
}

function pathBetween(from: HoleId, to: HoleId, direction: number) {
  const [start, end] = direction < 0 ? [locate(to), locate(from)] : [locate(from), locate(to)];
  const arch = Math.min(29, 12 + 0.08 * Math.abs(start.x - end.x));
  const startY = start.y > height * .7 ? start.y - arch : start.y + arch;
  const endY = end.y > height * .7 ? end.y - arch : end.y + arch;
  return `M ${start.x} ${start.y} C ${start.x} ${startY}, ${end.x} ${endY}, ${end.x} ${end.y}`;
}

function wireTone(wire: Wire) {
  if (wire.from.startsWith("P") || wire.to.startsWith("P")) return "power";
  if (wire.from.startsWith("N") || wire.to.startsWith("N")) return "ground";
  return "signal";
}

type BoardProps = {
  circuit: Circuit;
  tool: Tool;
  zoomed: boolean;
  contrast: boolean;
  running: boolean;
  switchClosed: boolean;
  highlighted: ReadonlySet<HoleId>;
  startWire?: HoleId;
  selectedPart?: string;
  activeParts: ReadonlySet<string>;
  readings?: Partial<Record<string, Reading>>;
  onHole: (hole: HoleId) => void;
  onHoverHole: (hole?: HoleId) => void;
  onPart: (part: PartPlacement) => void;
  onDragPart: (event: PointerEvent<HTMLButtonElement>, part: PartPlacement) => void;
};

export function Breadboard({
  circuit, tool, zoomed, contrast, running, switchClosed, highlighted, startWire, selectedPart, activeParts, readings, onHole, onHoverHole, onPart, onDragPart,
}: BoardProps) {
  const [tabStop, setTabStop] = useState<HoleId>("A1");
  const occupied = new Set(circuit.parts.flatMap((part) => partPins(part)));

  function moveFocus(event: KeyboardEvent<HTMLButtonElement>, row: number, column: number) {
    const next = { row, column };
    switch (event.key) {
      case "ArrowUp": next.row--; break;
      case "ArrowDown": next.row++; break;
      case "ArrowLeft": next.column--; break;
      case "ArrowRight": next.column++; break;
      default: return;
    }
    const hole = board[next.row * 10 + next.column];
    if (next.row < 0 || next.row > 5 || next.column < 0 || next.column > 9 || !hole) return;
    event.preventDefault();
    event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`[data-forge-hole="${hole.id}"]`)?.focus();
  }

  return (
    <div className={styles.boardViewport}>
      <div className={styles.board} data-zoomed={zoomed} role="group" aria-label="Solderless breadboard">
        <span className={styles.channel} aria-hidden="true" />
        <span className={styles.rail} aria-hidden="true" />
        <span className={styles.rail} data-ground="true" aria-hidden="true" />
        <span className={styles.railName} style={{ top: "10%" }} aria-hidden="true">+</span>
        <span className={styles.railName} style={{ top: "90%" }} aria-hidden="true">−</span>
        {(["A", "B", "C", "D"] as const).map((row) => (
          <span key={row} className={styles.railName} style={{ top: `${(100 * rowHeight[row]) / height}%` }} aria-hidden="true">{row}</span>
        ))}
        {board.filter(({ row }) => row === "A").map(({ column }) => (
          <span key={column} className={styles.columnLabel} style={{ left: `${(100 * boardX(column)) / width}%` }} aria-hidden="true">{column}</span>
        ))}
        {board.map((hole, index) => (
          <button
            key={hole.id}
            type="button"
            data-forge-hole={hole.id}
            data-target={highlighted.has(hole.id)}
            data-armed={startWire === hole.id}
            data-occupied={occupied.has(hole.id)}
            tabIndex={tabStop === hole.id ? 0 : -1}
            aria-label={`Hole ${hole.id}, ${hole.label}${occupied.has(hole.id) ? ", occupied by a component lead" : ""}`}
            title={`${hole.id} · ${hole.label}`}
            className={styles.hole}
            style={position(locate(hole.id))}
            onClick={() => onHole(hole.id)}
            onPointerEnter={(event) => { if (event.pointerType === "mouse") onHoverHole(hole.id); }}
            onPointerLeave={(event) => { if (event.pointerType === "mouse") onHoverHole(); }}
            onFocus={() => { setTabStop(hole.id); onHoverHole(hole.id); }}
            onBlur={() => onHoverHole()}
            onKeyDown={(event) => moveFocus(event, Math.floor(index / 10), index % 10)}
          />
        ))}
        <svg className={styles.connectionLayer} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
          {circuit.wires.map((wire) => {
            const reading = readings?.[wire.id];
            const d = pathBetween(wire.from, wire.to, reading?.currentMa ?? 0);
            const role = reading?.role ?? wireTone(wire);
            return (
              <g key={wire.id}>
                <path className={styles.wireShadow} d={d} />
                <path className={styles.wireSheath} data-role={role} d={d} />
                {contrast && role !== "power" && <path className={styles.wirePattern} data-role={role} d={d} />}
                {running && reading?.active && <path data-forge-live-wire className={styles.wirePulse} d={d} />}
              </g>
            );
          })}
        </svg>
        {circuit.parts.map((part) => {
          const locations = partPins(part).map(locate);
          const [first, second] = locations;
          if (!first || !second) return null;
          const { name, pins } = parts[part.kind];
          const dip = isLogicIC(part.kind);
          const center = dip ? {
            x: locations.reduce((sum, pin) => sum + pin.x, 0) / locations.length,
            y: (rowHeight.B + rowHeight.C) / 2,
          } : { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
          const active = activeParts.has(part.id) || ((part.kind === "switch" || part.kind === "button") && switchClosed);
          return (
            <button
              key={part.id}
              type="button"
              className={styles.placedPart}
              data-selected={selectedPart === part.id}
              data-dip={dip}
              data-wire-tool={tool === "wire" || tool === "probe"}
              tabIndex={tool === "wire" || tool === "probe" ? -1 : 0}
              aria-label={`Inspect ${name} at ${part.anchor}`}
              title={dip ? `${name} · pin 1 at ${partPins(part)[0]}` : `${name} · ${pins[0]} / ${pins[1]}`}
              style={position(center)}
              onPointerDown={(event) => onDragPart(event, part)}
              onClick={() => onPart(part)}
            >
              <PartModel kind={part.kind} active={active} flipped={part.flipped} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ConnectedHoles({ hole }: { hole: HoleId }) {
  const anchor = boardById.get(hole);
  if (!anchor) return null;
  const linked = board.filter(({ group }) => group === anchor.group).map(({ id }) => id);
  return <p className="text-sm"><strong>{hole}</strong> shares a conductor with {linked.filter((id) => id !== hole).join(", ")}.</p>;
}

export function holesOnConductor(id: HoleId) {
  const selected = boardById.get(id);
  return new Set(board.filter(({ group }) => group === selected?.group).map(({ id }) => id));
}

export function isHole(id: string | undefined): id is HoleId {
  return boardById.has(id as HoleId);
}

