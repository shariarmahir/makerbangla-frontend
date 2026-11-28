const rows = ["P", "A", "B", "C", "D", "N"] as const;
const columns = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export type Row = (typeof rows)[number];
type Column = (typeof columns)[number];
export type HoleId = `${Row}${Column}`;
type Group = "P" | "N" | `upper-${Column}` | `lower-${Column}`;

export const board = rows.flatMap((row) => columns.map((column) => ({
  id: `${row}${column}` as HoleId,
  row,
  column,
  group: row === "P" || row === "N" ? row : `${row === "A" || row === "B" ? "upper" : "lower"}-${column}` as Group,
  label: row === "P" ? `Positive rail ${column}` : row === "N" ? `Ground rail ${column}` : `${row}${column}`,
})));
const holes = new Map(board.map((hole) => [hole.id, hole]));
const groups = Array.from(new Set(board.map(({ group }) => group)));

type PartSpec = {
  name: string;
  value: string;
  description: string;
  pins: readonly string[];
  tone: "blue" | "amber" | "red" | "sky";
  category: "Power" | "Inputs" | "Passive" | "Outputs" | "Logic ICs";
  sku: string | null;
  productSlug: string | null;
  price: number;
};

const logicPins = ["1A", "1B", "1Y", "2A", "2B", "2Y", "GND", "3Y", "3A", "3B", "4Y", "4A", "4B", "VCC"];

export const parts = {
  battery: { name: "Battery pack", value: "4.5 V DC", description: "Supplies the board. Connect positive to the red rail and negative to the ground rail.", pins: ["+", "−"], tone: "blue", category: "Power", sku: null, productSlug: null, price: 30 },
  switch: { name: "Slide switch", value: "SPST", description: "Closes or opens the circuit when you toggle the test control.", pins: ["In", "Out"], tone: "sky", category: "Inputs", sku: null, productSlug: null, price: 12 },
  button: { name: "Pushbutton", value: "Normally open", description: "Closes the circuit when pressed. Release it to interrupt the current path.", pins: ["In", "Out"], tone: "sky", category: "Inputs", sku: null, productSlug: null, price: 12 },
  resistor220: { name: "220 Ω resistor", value: "220 Ω · ¼ W", description: "Limits LED current. A resistor works in either direction.", pins: ["Lead", "Lead"], tone: "amber", category: "Passive", sku: "MB-PRO-003", productSlug: "resistor-kit", price: 8 },
  resistor10k: { name: "10 kΩ resistor", value: "10 kΩ · ¼ W", description: "A higher resistance for low-current bias and divider circuits.", pins: ["Lead", "Lead"], tone: "amber", category: "Passive", sku: "MB-PRO-003", productSlug: "resistor-kit", price: 8 },
  resistorCustom: { name: "Precision resistor", value: "Choose resistance", description: "Pick a resistance value for your design. Both leads are interchangeable.", pins: ["Lead", "Lead"], tone: "amber", category: "Passive", sku: null, productSlug: null, price: 8 },
  photoresistor: { name: "Photoresistor", value: "Light-controlled · 100 Ω–2.2 kΩ", description: "Higher light levels lower its resistance in this practice model.", pins: ["Lead", "Lead"], tone: "amber", category: "Inputs", sku: null, productSlug: null, price: 12 },
  led: { name: "Red LED", value: "≈2.0 V · 20 mA", description: "Current flows from the anode to the cathode. Protect the LED with a resistor in series.", pins: ["Anode +", "Cathode −"], tone: "red", category: "Outputs", sku: "MB-PRO-005", productSlug: "led-5mm-assorted", price: 10 },
  ledYellow: { name: "Yellow LED", value: "≈2.0 V · 20 mA", description: "Build a second branch with its own current-limiting resistor.", pins: ["Anode +", "Cathode −"], tone: "amber", category: "Outputs", sku: "MB-PRO-005", productSlug: "led-5mm-assorted", price: 10 },
  buzzer: { name: "Active buzzer", value: "3–5 V DC", description: "Sounds when its terminals receive at least 3 V in the correct direction.", pins: ["+", "−"], tone: "blue", category: "Outputs", sku: null, productSlug: null, price: 18 },
  potentiometer: { name: "Potentiometer", value: "100–1,000 Ω", description: "A two-terminal adjustable resistor in this lab. Raise its resistance to dim the LED.", pins: ["End", "Wiper"], tone: "sky", category: "Passive", sku: null, productSlug: null, price: 20 },
  hc08: { name: "74HC08 AND IC", value: "DIP-14 · 4 AND gates", description: "Place across the centre gap. Wire pin 14 to positive and pin 7 to ground. An AND output is HIGH when both inputs are HIGH.", pins: logicPins, tone: "blue", category: "Logic ICs", sku: null, productSlug: null, price: 45 },
  hc00: { name: "74HC00 NAND IC", value: "DIP-14 · 4 NAND gates", description: "Place across the centre gap. Wire pin 14 to positive and pin 7 to ground. A NAND output is LOW when both inputs are HIGH.", pins: logicPins, tone: "blue", category: "Logic ICs", sku: null, productSlug: null, price: 45 },
} satisfies Record<string, PartSpec>;
export type PartKind = keyof typeof parts;
export function isLogicIC(kind: PartKind) {
  return kind === "hc08" || kind === "hc00";
}
export const partKinds = Object.keys(parts) as PartKind[];

export type PartPlacement = { id: string; kind: PartKind; anchor: HoleId; flipped: boolean; setting?: number };
export type Wire = { id: string; from: HoleId; to: HoleId };
export type Circuit = { parts: readonly PartPlacement[]; wires: readonly Wire[] };
export const emptyCircuit: Circuit = { parts: [], wires: [] };
const maxParts = 18;
const maxWires = 30;
const batteryVolts = 4.5;

export function getHole(id: HoleId) {
  return holes.get(id);
}

function isHole(value: unknown): value is HoleId {
  return typeof value === "string" && holes.has(value as HoleId);
}

function isKind(value: unknown): value is PartKind {
  return partKinds.some((kind) => kind === value);
}

function adjacent(anchor: HoleId): HoleId | undefined {
  const first = holes.get(anchor);
  if (!first || first.column === 10 || first.row === "P" || first.row === "N") return;
  return `${first.row}${first.column + 1}` as HoleId;
}

/** Connector order follows the part labels, regardless of which way it is facing. */
export function partPins(part: PartPlacement): HoleId[] {
  if (isLogicIC(part.kind)) {
    const hole = holes.get(part.anchor);
    if (!hole || hole.row !== "B" || hole.column > 4) return [];
    const top = Array.from({ length: 7 }, (_, index) => `B${hole.column + index}` as HoleId);
    const bottom = Array.from({ length: 7 }, (_, index) => `C${hole.column + 6 - index}` as HoleId);
    return part.flipped ? [...bottom, ...top] : [...top, ...bottom];
  }
  const second = adjacent(part.anchor) ?? part.anchor;
  return part.flipped ? [second, part.anchor] : [part.anchor, second];
}

function fits(circuit: Circuit, kind: PartKind, anchor: HoleId, ignoreId?: string): boolean {
  if (!isLogicIC(kind) && !adjacent(anchor)) return false;
  const footprint = partPins({ id: "", kind, anchor, flipped: false });
  return footprint.length > 0 && circuit.parts.every((part) => part.id === ignoreId || !partPins(part).some((pin) => footprint.includes(pin)));
}

function nextId(items: readonly { id: string }[], prefix: string) {
  const taken = new Set(items.map(({ id }) => id));
  for (let suffix = 1; suffix <= items.length + 1; suffix++) {
    const id = `${prefix}${suffix}`;
    if (!taken.has(id)) return id;
  }
  throw new Error("No available placement ID");
}

export function placePart(circuit: Circuit, kind: PartKind, anchor: HoleId, flipped = false, setting?: number): Circuit {
  if (!isKind(kind) || circuit.parts.length >= maxParts || !fits(circuit, kind, anchor) || !validSetting(kind, setting)) return circuit;
  return { ...circuit, parts: [...circuit.parts, { id: nextId(circuit.parts, "p"), kind, anchor, flipped, ...(setting !== undefined && { setting }) }] };
}

function editPart(circuit: Circuit, id: string, edit: (part: PartPlacement) => PartPlacement): Circuit {
  if (!circuit.parts.some((part) => part.id === id)) return circuit;
  return { ...circuit, parts: circuit.parts.map((part) => part.id === id ? edit(part) : part) };
}

export function movePart(circuit: Circuit, id: string, anchor: HoleId): Circuit {
  const part = circuit.parts.find((item) => item.id === id);
  if (!part || !fits(circuit, part.kind, anchor, id) || part.anchor === anchor) return circuit;
  return editPart(circuit, id, (part) => ({ ...part, anchor }));
}

export function flipPart(circuit: Circuit, id: string): Circuit {
  return editPart(circuit, id, (part) => ({ ...part, flipped: !part.flipped }));
}

function validSetting(kind: PartKind, value: unknown) {
  if (value === undefined) return true;
  if (typeof value !== "number" || !Number.isFinite(value)) return false;
  if (kind === "resistorCustom") return value >= 0.001 && value <= 100_000_000;
  return (kind === "potentiometer" || kind === "photoresistor") && Number.isInteger(value) && value >= 0 && value <= 100;
}

export function setPartValue(circuit: Circuit, id: string, value: number): Circuit {
  const part = circuit.parts.find((item) => item.id === id);
  if (!part || !validSetting(part.kind, value) || part.setting === value) return circuit;
  return editPart(circuit, id, (item) => ({ ...item, setting: value }));
}

export function removePart(circuit: Circuit, id: string): Circuit {
  if (!circuit.parts.some((part) => part.id === id)) return circuit;
  return { ...circuit, parts: circuit.parts.filter((part) => part.id !== id) };
}

function canConnect(circuit: Circuit, from: HoleId, to: HoleId): boolean {
  return isHole(from) && isHole(to) && holes.get(from)?.group !== holes.get(to)?.group &&
    !circuit.wires.some((wire) => (wire.from === from && wire.to === to) || (wire.from === to && wire.to === from));
}

export function connectWire(circuit: Circuit, from: HoleId, to: HoleId): Circuit {
  if (circuit.wires.length >= maxWires || !canConnect(circuit, from, to)) return circuit;
  return { ...circuit, wires: [...circuit.wires, { id: nextId(circuit.wires, "w"), from, to }] };
}

export function removeWire(circuit: Circuit, id: string): Circuit {
  if (!circuit.wires.some((wire) => wire.id === id)) return circuit;
  return { ...circuit, wires: circuit.wires.filter((wire) => wire.id !== id) };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

/** Reconstruct the only values accepted from browser storage or saved links. */
export function parseCircuit(value: unknown): Circuit | null {
  if (!isRecord(value) || !Array.isArray(value.parts) || !Array.isArray(value.wires) ||
    value.parts.length > maxParts || value.wires.length > maxWires) return null;
  const placements: PartPlacement[] = [];
  const wires: Wire[] = [];
  const circuit = { parts: placements, wires };
  const ids = new Set<string>();
  for (const item of value.parts) {
    if (!isRecord(item) || typeof item.id !== "string" || !/^p[1-9]\d{0,2}$/.test(item.id) || ids.has(item.id) ||
      !isKind(item.kind) || !isHole(item.anchor) || typeof item.flipped !== "boolean" || !fits(circuit, item.kind, item.anchor)) return null;
    const { id, kind, anchor, flipped, setting } = item;
    if (!validSetting(kind, setting)) return null;
    placements.push({ id, kind, anchor, flipped, ...(typeof setting === "number" && { setting }) });
    ids.add(id);
  }
  for (const item of value.wires) {
    if (!isRecord(item) || typeof item.id !== "string" || !/^w[1-9]\d{0,2}$/.test(item.id) || ids.has(item.id) ||
      !isHole(item.from) || !isHole(item.to) || !canConnect(circuit, item.from, item.to)) return null;
    wires.push({ id: item.id, from: item.from, to: item.to });
    ids.add(item.id);
  }
  return circuit;
}

export type Difficulty = "Apprentice" | "Engineer" | "Advanced";
export type Mission = {
  id: string;
  title: string;
  difficulty: Difficulty;
  summary: string;
  objective: string;
  inventory: readonly PartKind[];
  schematic: readonly string[];
  hints: readonly string[];
  starter: Circuit;
  solution: Circuit;
};

type FixturePart = readonly [PartKind, HoleId, boolean?];
type FixtureWire = readonly [HoleId, HoleId];

function fixture(placements: readonly FixturePart[], wiring: readonly FixtureWire[] = []): Circuit {
  const circuit = placements.reduce((state, [kind, hole, flipped]) => placePart(state, kind, hole, flipped), emptyCircuit);
  return wiring.reduce((state, [from, to]) => connectWire(state, from, to), circuit);
}

const railWires = [["B1", "P1"], ["B2", "N1"], ["P3", "A3"]] satisfies FixtureWire[];
const firstInventory = ["battery", "switch", "resistor220", "led"] satisfies PartKind[];
const firstParts = [["battery", "A1"], ["switch", "B3"], ["resistor220", "A4"], ["led", "D5"]] satisfies FixturePart[];
const firstWires = [...railWires, ["B5", "C5"], ["C6", "N6"]] satisfies FixtureWire[];
const seriesHints = [
  "A and B share a connection in each column. The lower C and D pair has its own connection. The two halves meet only through a wire or part.",
  "Use a red-rail jumper to the switch, then put 220 Ω in series with the LED. Return the LED cathode to the ground rail.",
  "The LED's anode faces the resistor. If the leads are reversed, select the LED and use Rotate.",
];

export const missions: readonly Mission[] = [
  {
    id: "light-sensor",
    title: "Light sensor",
    difficulty: "Apprentice",
    summary: "Make an LED respond to light and measure the change in current.",
    objective: "Build a light-sensitive LED circuit and adjust the light level on the photoresistor.",
    inventory: [...firstInventory, "photoresistor"],
    schematic: ["Battery + → switch → 220 Ω → photoresistor → LED", "LED cathode → ground"],
    hints: ["Put the photoresistor in the same current path as the LED.", "Select the photoresistor and change its light level. Brighter light should increase LED current."],
    starter: fixture([["photoresistor", "D3"], ["led", "A8", true]]),
    solution: fixture([firstParts[0], firstParts[1], firstParts[2], ["photoresistor", "B5"], ["led", "A6"]], [...railWires, ["B7", "N7"]]),
  },
  {
    id: "light-the-led",
    title: "Light the LED",
    difficulty: "Apprentice",
    summary: "Restore a messy bench and make one LED light safely.",
    objective: "Build a 4.5 V circuit that lights the LED when the switch closes and turns it off when the switch opens.",
    inventory: firstInventory,
    schematic: ["Battery + → switch → 220 Ω → LED anode", "LED cathode → Battery −"],
    hints: seriesHints,
    starter: fixture([["led", "C3", true]]),
    solution: fixture(firstParts, firstWires),
  },
  {
    id: "two-leds",
    title: "Two LEDs",
    difficulty: "Engineer",
    summary: "Give red and yellow LEDs their own parallel paths.",
    objective: "Turn on both LEDs with one switch. Give each LED a separate 220 Ω resistor and a return to ground.",
    inventory: [...firstInventory, "resistor220", "ledYellow"],
    schematic: ["Battery + → switch → two parallel branches", "Branch 1: 220 Ω → red LED → ground", "Branch 2: 220 Ω → yellow LED → ground"],
    hints: ["Build the red branch on the upper half first.", "Share the switched power with the lower half using a jumper.", "The same supply voltage reaches both branches. Each LED should draw about 11 mA."],
    starter: fixture([["led", "D2", true], ["ledYellow", "A8"]]),
    solution: fixture([firstParts[0], firstParts[1], firstParts[2], ["led", "B5"], ["resistor220", "C4"], ["ledYellow", "D5"]],
      [...railWires, ["A6", "N6"], ["A4", "D4"], ["C6", "N7"]]),
  },
  {
    id: "button-control",
    title: "Button Control",
    difficulty: "Apprentice",
    summary: "Use a momentary input to control an LED.",
    objective: "Wire the pushbutton so pressing it lights the LED and releasing it opens the circuit.",
    inventory: ["battery", "button", "resistor220", "led"],
    schematic: ["Battery + → pushbutton → 220 Ω → LED", "LED cathode → Battery −"],
    hints: seriesHints,
    starter: fixture([["button", "D7"], ["resistor220", "A7"]]),
    solution: fixture([firstParts[0], ["button", "B3"], firstParts[2], firstParts[3]], firstWires),
  },
  {
    id: "buzzer-alarm",
    title: "Buzzer Alarm",
    difficulty: "Apprentice",
    summary: "Close a low-voltage circuit to sound an alert.",
    objective: "Connect the buzzer so it is on while the switch is closed and off while the switch is open.",
    inventory: ["battery", "switch", "buzzer"],
    schematic: ["Battery + → switch → buzzer +", "Buzzer − → ground"],
    hints: ["The buzzer needs at least 3 V across its pins.", "Polarity matters. Connect its negative pin to ground."],
    starter: fixture([["buzzer", "D5", true]]),
    solution: fixture([firstParts[0], firstParts[1], ["buzzer", "A4"]], [...railWires, ["B5", "N5"]]),
  },
  {
    id: "potentiometer-dimmer",
    title: "Potentiometer Dimmer",
    difficulty: "Engineer",
    summary: "Turn a dial to control how much current reaches an LED.",
    objective: "Add the variable resistor in series with the 220 Ω resistor and verify that turning it changes LED current.",
    inventory: [...firstInventory, "potentiometer"],
    schematic: ["Battery + → switch → 220 Ω → potentiometer → LED", "LED cathode → ground"],
    hints: ["Keep the fixed resistor in series even at the lowest dial setting.", "A higher resistance reduces current and makes the LED dimmer."],
    starter: fixture([["potentiometer", "D3"], ["led", "A8", true]]),
    solution: fixture([firstParts[0], firstParts[1], firstParts[2], ["potentiometer", "B5"], ["led", "A6"]], [...railWires, ["B7", "N7"]]),
  },
];

export function getMission(id: string) {
  return missions.find((mission) => mission.id === id);
}

export type CircuitLog = { type: "system" | "power" | "error" | "warning" | "output" | "signal"; text: string };
export type OutputReading = { id: string; name: string; active: boolean; currentMa: number; voltage: number };
type WireReading = { voltage: number | null; currentMa: number; role: "power" | "ground" | "signal"; active: boolean };
export type CheckResult = {
  ok: boolean;
  solved: boolean;
  logs: CircuitLog[];
  voltage: number | null;
  currentMa: number | null;
  resistanceOhm: number | null;
  outputs: OutputReading[];
  wireReadings: Record<string, WireReading>;
  holeVoltages: Partial<Record<HoleId, number>>;
};

type Branch = { part: PartPlacement; from: Group; to: Group; resistance: number; forwardDrop: number; driverPins?: [Group, Group] };
type Conductor = { from: Group; to: Group; wire?: Wire };
type Reading = Branch & { voltage: number; current: number };

const isInput = (part: PartPlacement) => part.kind === "switch" || part.kind === "button";
const isLED = (part: PartPlacement) => part.kind === "led" || part.kind === "ledYellow";
const isOutput = (part: PartPlacement) => parts[part.kind].category === "Outputs";
const groupOf = (hole: HoleId) => holes.get(hole)!.group;
const pinsOf = (part: PartPlacement) => partPins(part).map(groupOf) as [Group, Group];

function resistance(part: PartPlacement): number {
  switch (part.kind) {
    case "resistor220": return 220;
    case "resistor10k": return 10_000;
    case "resistorCustom": return part.setting ?? 1_000;
    case "photoresistor": return 2_200 - (part.setting ?? 75) * 21;
    case "potentiometer": return 100 + (part.setting ?? 50) * 9;
    case "buzzer": return 220;
    default: return 5;
  }
}

function netGroups(conductors: Conductor[]) {
  const parents = new Map(groups.map((group) => [group, group]));
  function root(group: Group): Group {
    const parent = parents.get(group)!;
    if (parent === group) return group;
    const result = root(parent);
    parents.set(group, result);
    return result;
  }
  for (const { from, to } of conductors) parents.set(root(to), root(from));
  return root;
}

function reachable(start: readonly Group[], edges: readonly { from: Group; to: Group }[]): Set<Group> {
  const seen = new Set(start);
  const queue = [...start];
  for (let index = 0; index < queue.length; index++) {
    const node = queue[index];
    for (const { from, to } of edges) {
      const next = from === node ? to : to === node ? from : null;
      if (next && !seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return seen;
}

/** Pivoted Gaussian elimination for the small, grounded nodal system. */
function solveLinear(matrix: number[][], rhs: number[]): number[] | null {
  for (let col = 0; col < rhs.length; col++) {
    let pivot = col;
    for (let row = col + 1; row < rhs.length; row++) {
      if (Math.abs(matrix[row][col]) > Math.abs(matrix[pivot][col])) pivot = row;
    }
    if (Math.abs(matrix[pivot][col]) < 1e-12) return null;
    [matrix[pivot], matrix[col]] = [matrix[col], matrix[pivot]];
    [rhs[pivot], rhs[col]] = [rhs[col], rhs[pivot]];
    for (let row = col + 1; row < rhs.length; row++) {
      const scale = matrix[row][col] / matrix[col][col];
      for (let entry = col; entry < rhs.length; entry++) matrix[row][entry] -= scale * matrix[col][entry];
      rhs[row] -= scale * rhs[col];
    }
  }
  const result = new Array<number>(rhs.length);
  for (let row = rhs.length - 1; row >= 0; row--) {
    let value = rhs[row];
    for (let col = row + 1; col < rhs.length; col++) value -= matrix[row][col] * result[col];
    result[row] = value / matrix[row][row];
  }
  return result;
}

function operatingPoint(branches: Branch[], positive: Group, negative: Group) {
  const known = new Map<Group, number>([[positive, batteryVolts], [negative, 0]]);
  const nodes = Array.from(reachable([positive, negative], branches)).filter((group) => !known.has(group));
  const indexOf = new Map(nodes.map((group, index) => [group, index]));
  const visited = new Set<string>();
  let conducting = branches.map(() => true);
  for (let iteration = 0; iteration < 32; iteration++) {
    const key = conducting.map(Number).join("");
    if (visited.has(key)) return null;
    visited.add(key);
    const matrix = nodes.map(() => nodes.map(() => 0));
    const rhs = nodes.map(() => 0);
    branches.forEach(({ from, to, forwardDrop, resistance }, index) => {
      const i = indexOf.get(from);
      const j = indexOf.get(to);
      if (from === to || (i === undefined && j === undefined)) return;
      // A tiny off-state conductance anchors nodes around a reverse-biased LED.
      const g = conducting[index] ? 1 / resistance : 1e-8;
      const drop = conducting[index] ? forwardDrop : 0;
      if (i !== undefined) {
        matrix[i][i] += g;
        rhs[i] += g * (drop + (known.get(to) ?? 0));
        if (j !== undefined) matrix[i][j] -= g;
      }
      if (j !== undefined) {
        matrix[j][j] += g;
        rhs[j] += g * ((known.get(from) ?? 0) - drop);
        if (i !== undefined) matrix[j][i] -= g;
      }
    });
    const solution = solveLinear(matrix, rhs);
    if (!solution) return null;
    const voltages = new Map(known);
    nodes.forEach((node, index) => voltages.set(node, solution[index]));
    const next = branches.map(({ from, to, forwardDrop }) =>
      forwardDrop === 0 || (voltages.get(from) ?? 0) - (voltages.get(to) ?? 0) > forwardDrop + 1e-6);
    if (next.every((value, index) => value === conducting[index])) return { voltages, conducting };
    conducting = next;
  }
  return null;
}

function conductorCurrents(conductors: Conductor[], readings: Reading[], battery: PartPlacement, total: number) {
  const demand = new Map<Group, number>();
  const currents = new Map<string, number>();
  const visited = new Set<Group>();
  const add = (node: Group, value: number) => demand.set(node, (demand.get(node) ?? 0) + value);
  for (const { part, current, driverPins } of readings) {
    const [from, to] = driverPins ?? pinsOf(part);
    add(from, current);
    add(to, -current);
  }
  const [positive, negative] = pinsOf(battery);
  add(positive, -total);
  add(negative, total);
  function route(node: Group): number {
    visited.add(node);
    let load = demand.get(node) ?? 0;
    for (const { from, to, wire } of conductors) {
      const next = node === from ? to : node === to ? from : null;
      if (!next || visited.has(next)) continue;
      const childLoad = route(next);
      if (wire) currents.set(wire.id, node === from ? childLoad : -childLoad);
      load += childLoad;
    }
    return load;
  }
  // A deterministic spanning path draws each net's current once. Ideal jumper loops have no unique flow split.
  for (const group of [positive, negative, ...groups]) if (!visited.has(group)) route(group);
  return currents;
}

const logicChannels = [[1, 2, 3], [4, 5, 6], [9, 10, 8], [12, 13, 11]] as const;

function solveLogic(circuit: Circuit, passive: Branch[], net: (group: Group) => Group, positive: Group, negative: Group) {
  const gates = circuit.parts.filter(({ kind }) => isLogicIC(kind)).flatMap((part) => {
    const pins = partPins(part).map(groupOf);
    return logicChannels.map(([a, b, y], index) => ({
      part, index, a: net(pins[a - 1]), b: net(pins[b - 1]), y: net(pins[y - 1]),
      yPin: pins[y - 1], ground: pins[6], supply: pins[13],
    }));
  });
  if (gates.some((gate) => net(gate.supply) !== positive || net(gate.ground) !== negative)) {
    return { error: "Check IC power. Connect pin 14 (VCC) to battery positive and pin 7 (GND) to ground." } as const;
  }
  const touched = new Set(circuit.wires.flatMap(({ from, to }) => [net(groupOf(from)), net(groupOf(to))]));
  for (const { from, to } of passive) { touched.add(from); touched.add(to); }
  const inputNodes = new Set(gates.flatMap(({ a, b }) => [a, b]));
  const bit = (voltage: number | undefined) => voltage === undefined ? null :
    voltage <= batteryVolts * 0.3 ? false : voltage >= batteryVolts * 0.7 ? true : null;
  let state: (boolean | null)[] = gates.map(() => null);
  const visited = new Set<string>();
  for (let iteration = 0; iteration <= gates.length + 2; iteration++) {
    const key = JSON.stringify(state);
    if (visited.has(key)) break;
    visited.add(key);
    const drivers: Branch[] = gates.flatMap((gate, index) => {
      const high = state[index];
      if (high === null) return [];
      return [{
        part: gate.part, from: high ? positive : negative, to: gate.y,
        driverPins: [high ? gate.supply : gate.ground, gate.yPin], resistance: 100, forwardDrop: 0,
      }];
    });
    if (drivers.some(({ to }) => to === positive || to === negative) || new Set(drivers.map(({ to }) => to)).size !== drivers.length) {
      return { error: "An IC output is tied to a power rail or another driven output. Separate the output nets." } as const;
    }
    const branches = [...passive, ...drivers];
    const point = operatingPoint(branches, positive, negative);
    if (!point) break;
    const next = gates.map((gate) => {
      const a = bit(point.voltages.get(gate.a));
      const b = bit(point.voltages.get(gate.b));
      if (a === null || b === null) return null;
      return gate.part.kind === "hc00" ? !(a && b) : a && b;
    });
    if (next.every((value, index) => value === state[index])) {
      const floating = gates.find((gate, index) => state[index] === null && (touched.has(gate.y) || inputNodes.has(gate.y)));
      if (floating) return { error: `${parts[floating.part.kind].name}, gate ${floating.index + 1}, has a floating input or an undefined logic level. Add a pull-up or pull-down.` } as const;
      const logic = gates.flatMap((gate, index) => state[index] === null ? [] :
        [`${parts[gate.part.kind].name} · gate ${gate.index + 1} output ${state[index] ? "HIGH" : "LOW"}`]);
      return { error: null, branches, point, logic } as const;
    }
    state = next;
  }
  return { error: "The circuit did not settle. Check logic feedback and conflicting connections." } as const;
}

function simulate(circuit: Circuit, battery: PartPlacement, switchesOn: boolean) {
  const conductors: Conductor[] = circuit.wires.map((wire) => ({ from: groupOf(wire.from), to: groupOf(wire.to), wire }));
  if (switchesOn) for (const part of circuit.parts.filter(isInput)) {
    const [from, to] = pinsOf(part);
    conductors.push({ from, to });
  }
  const net = netGroups(conductors);
  const [supplyPin, returnPin] = pinsOf(battery);
  const positive = net(supplyPin);
  const negative = net(returnPin);
  if (positive === negative) return { error: "Short circuit. A wire or closed switch links battery positive directly to ground." } as const;
  if (net("P") === negative || net("N") === positive) {
    return { error: "Rail polarity is reversed. Connect battery positive to the red rail and battery negative to the ground rail." } as const;
  }

  const passive: Branch[] = circuit.parts.filter((part) => part !== battery && !isInput(part) && !isLogicIC(part.kind)).map((part) => {
    const [from, to] = pinsOf(part).map(net);
    return { part, from, to, resistance: resistance(part), forwardDrop: isLED(part) ? 2 : 0 };
  });
  const solution = solveLogic(circuit, passive, net, positive, negative);
  if (solution.error !== null) return solution;
  const { branches, point, logic } = solution;
  const readings: Reading[] = branches.map((branch, index) => {
    const voltage = (point.voltages.get(branch.from) ?? 0) - (point.voltages.get(branch.to) ?? 0);
    const current = point.conducting[index] && branch.from !== branch.to ? (voltage - branch.forwardDrop) / branch.resistance : 0;
    return { ...branch, voltage, current };
  });
  const total = readings.reduce((sum, reading) => sum + (reading.from === positive ? reading.current : 0) - (reading.to === positive ? reading.current : 0), 0);
  if (total > 0.5) return { error: "The load exceeds this training supply’s 500 mA limit. Check for a short or use a higher resistance." } as const;
  const currents = conductorCurrents(conductors, readings, battery, total);
  const wireReadings: CheckResult["wireReadings"] = {};
  for (const wire of circuit.wires) {
    const group = net(groupOf(wire.from));
    const voltage = point.voltages.get(group) ?? null;
    const currentMa = (currents.get(wire.id) ?? 0) * 1_000;
    wireReadings[wire.id] = {
      voltage,
      currentMa,
      role: group === positive ? "power" : group === negative ? "ground" : "signal",
      active: Math.abs(currentMa) > 0.05,
    };
  }
  const holeVoltages: CheckResult["holeVoltages"] = {};
  for (const { id, group } of board) {
    const voltage = point.voltages.get(net(group));
    if (voltage !== undefined) holeVoltages[id] = voltage;
  }

  const outputs = readings.filter(({ part }) => isOutput(part)).map(({ part, voltage, current }) => ({
    id: part.id,
    name: parts[part.kind].name,
    voltage,
    currentMa: current * 1_000,
    active: part.kind === "buzzer" ? voltage >= 3 : current >= 0.0005,
  }));

  return { readings, outputs, wireReadings, holeVoltages, total, positive, negative, rails: [net("P"), net("N")] as const, logic, error: null };
}

type Simulation = Extract<ReturnType<typeof simulate>, { error: null }>;

function validateOutputs({ readings, positive, negative }: Simulation, logs: CircuitLog[]) {
  for (const output of readings.filter(({ part }) => isOutput(part))) {
    const { part, voltage, current } = output;
    const name = parts[part.kind].name;
    const rest = readings.filter((reading) => reading !== output);
    const driverNets = new Set(rest.filter(({ driverPins }) => driverPins).map(({ to }) => to));
    const passive = rest.filter(({ driverPins }) => !driverPins);
    const onDrivenNet = [...reachable([output.from, output.to], passive)].some((group) => driverNets.has(group));
    if (isLED(part) && onDrivenNet && Math.abs(voltage) < 0.05 && output.from !== output.to) continue;
    const connectedToPositive = reachable([positive], rest);
    const connectedToGround = reachable([negative], rest);
    if (voltage < -0.05) {
      logs.push({ type: "error", text: `${name} is reversed. Rotate it so its positive terminal faces the supply path.` });
    } else if (!connectedToPositive.has(output.from) || !connectedToGround.has(output.to) || output.from === output.to) {
      logs.push({ type: "error", text: `${name} has an open or bypassed connection. Trace its supply and return to ground.` });
    } else if (isLED(part) && current > 0.020) {
      logs.push({ type: "error", text: `${name} exceeds 20 mA. Put a suitable current-limiting resistor in series.` });
    } else if (isLED(part) && current < 0.0005) {
      logs.push({ type: "error", text: `${name} has too little forward current. Check the voltage and resistor path.` });
    } else if (part.kind === "buzzer" && voltage < 3) {
      logs.push({ type: "error", text: "The buzzer needs at least 3 V. Check for a missing connection or excess resistance." });
    }
  }
}

function matchesInventory(circuit: Circuit, mission: Mission) {
  return circuit.parts.length === mission.inventory.length && partKinds.every((kind) =>
    circuit.parts.filter((part) => part.kind === kind).length === mission.inventory.filter((item) => item === kind).length);
}

export function checkCircuit(circuit: Circuit, missionId?: string, switchesOn = true): CheckResult {
  const logs: CircuitLog[] = [{ type: "system", text: "Checking the breadboard with the low-voltage DC model." }];
  const reject = (reason: string): CheckResult => ({
    ok: false, solved: false,
    logs: [...logs, { type: "error", text: reason }],
    voltage: null, currentMa: null, resistanceOhm: null,
    outputs: [], wireReadings: {}, holeVoltages: {},
  });
  const valid = parseCircuit(circuit);
  if (!valid) return reject("This circuit contains invalid or overlapping placements.");
  const batteries = valid.parts.filter(({ kind }) => kind === "battery");
  if (batteries.length !== 1) return reject(batteries.length ? "Use one battery pack in this DC model." : "Add the 4.5 V battery pack before running.");
  const battery = batteries[0];
  const closed = simulate(valid, battery, true);
  if (closed.error !== null) return reject(closed.error);
  const hasInput = valid.parts.some(isInput);
  const opened = hasInput ? simulate(valid, battery, false) : closed;
  if (opened.error !== null) return reject(opened.error);
  const live = switchesOn ? closed : opened;
  logs.push({ type: "power", text: `Battery supply: ${batteryVolts.toFixed(1)} V DC.` });
  if (hasInput) logs.push({ type: "signal", text: switchesOn ? "Input contacts closed." : "Input contacts open." });
  for (const status of live.logic) logs.push({ type: "signal", text: status });
  validateOutputs(closed, logs);
  if (!closed.outputs.length) logs.push({ type: "warning", text: "Add an output component to see a light or buzzer response." });

  const mission = missionId ? getMission(missionId) : undefined;
  if (mission) {
    if (!matchesInventory(valid, mission)) logs.push({ type: "error", text: "Place all of the mission parts before submitting." });
    if (closed.rails[0] !== closed.positive || closed.rails[1] !== closed.negative) {
      logs.push({ type: "error", text: "Wire battery positive to the red rail and battery negative to the ground rail." });
    }
    if (opened.outputs.some(({ active }) => active)) logs.push({ type: "error", text: "An output is still on with the input open. Put the switch in the circuit’s current path." });
    if (mission.id === "two-leds" && closed.outputs.length === 2 && closed.outputs.some(({ currentMa }) => currentMa < 9 || currentMa > 13)) {
      logs.push({ type: "error", text: "Each LED needs its own 220 Ω branch. An LED in series with another LED gets much less current." });
    }
    if (mission.id === "potentiometer-dimmer" && closed.outputs.some(({ active }) => active)) {
      const pot = valid.parts.find(({ kind }) => kind === "potentiometer");
      if (pot) {
        const low = simulate(setPartValue(valid, pot.id, 0), battery, true);
        const high = simulate(setPartValue(valid, pot.id, 100), battery, true);
        if (low.error !== null || high.error !== null || (low.outputs[0]?.currentMa ?? 0) - (high.outputs[0]?.currentMa ?? 0) < 1) {
          logs.push({ type: "error", text: "The dimmer does not change LED current. Put it in series with the fixed resistor." });
        } else if (low.outputs.some(({ currentMa }) => currentMa > 20)) {
          logs.push({ type: "error", text: "The dimmer exceeds 20 mA at its lowest setting. Put the fixed resistor in series too." });
        }
      }
    }
    if (mission.id === "light-sensor") {
      const sensor = valid.parts.find(({ kind }) => kind === "photoresistor");
      if (sensor) {
        const dim = simulate(setPartValue(valid, sensor.id, 0), battery, true);
        const bright = simulate(setPartValue(valid, sensor.id, 100), battery, true);
        if (dim.error !== null || bright.error !== null || (bright.outputs[0]?.currentMa ?? 0) - (dim.outputs[0]?.currentMa ?? 0) < 2) {
          logs.push({ type: "error", text: "The LED current should increase in brighter light. Check that the photoresistor is in series." });
        } else if (bright.outputs.some(({ currentMa }) => currentMa > 20)) {
          logs.push({ type: "error", text: "The LED exceeds 20 mA at full light. Keep the 220 Ω resistor in series." });
        }
      }
    }
  }

  const ok = !logs.some(({ type }) => type === "error");
  for (const output of live.outputs) {
    logs.push({ type: "output", text: `${output.name}: ${output.active ? "ON" : "OFF"} · ${Math.abs(output.voltage).toFixed(2)} V · ${Math.abs(output.currentMa).toFixed(2)} mA.` });
  }
  logs.push({ type: "system", text: ok ? mission ? "Mission passed. Tested with the input open and closed." : "Check complete." : "Fix the circuit and run it again." });
  return {
    ok,
    solved: Boolean(mission && ok),
    logs,
    voltage: batteryVolts,
    currentMa: Math.max(0, live.total * 1_000),
    resistanceOhm: live.total > 0.000001 ? batteryVolts / live.total : null,
    outputs: live.outputs,
    wireReadings: ok ? live.wireReadings : Object.fromEntries(Object.entries(live.wireReadings).map(([id, reading]) => [id, { ...reading, active: false }])),
    holeVoltages: live.holeVoltages,
  };
}
