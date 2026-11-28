export const cubeModules = {
  power: { title: "Power", symbol: "PWR", ports: [1] },
  trace: { title: "Corner trace", symbol: "TRC", ports: [2, 3] },
  input: { title: "Input", symbol: "IN", ports: [0, 1] },
  relay: { title: "Signal trace", symbol: "TRC", ports: [2, 3] },
  logic: { title: "Logic", symbol: "AND", ports: [0, 3] },
  output: { title: "Indicator", symbol: "LED", ports: [1] },
} as const;

export type ModuleId = keyof typeof cubeModules;
export type Direction = 0 | 1 | 2 | 3;
export type Tile = { id: ModuleId; turns: Direction };
export type Cube = readonly (Tile | null)[];

const tile = (id: ModuleId, turns: Direction = 0): Tile => ({ id, turns });

export const initialCube: Cube = [
  tile("power", 2), tile("trace", 1), tile("input", 2),
  null, tile("output", 3), tile("logic", 1),
  null, tile("relay", 1), null,
];

export const directions = ["north", "east", "south", "west"] as const;

export function openPorts(block: Tile): Direction[] {
  return cubeModules[block.id].ports.map((direction) => ((direction + block.turns) % 4) as Direction);
}

export function rotateTile(board: Cube, index: number): Cube {
  return board.map((block, position) => block && position === index ? { ...block, turns: ((block.turns + 1) % 4) as Direction } : block);
}

export function swapTiles(board: Cube, from: number, to: number): Cube {
  if (!board[from] || from === to || to < 0 || to >= board.length) return board;
  return board.map((block, position) => position === from ? board[to] : position === to ? board[from] : block);
}

function neighbor(position: number, direction: Direction): number | null {
  const row = Math.floor(position / 3) + (direction === 0 ? -1 : direction === 2 ? 1 : 0);
  const column = position % 3 + (direction === 3 ? -1 : direction === 1 ? 1 : 0);
  if (row < 0 || row > 2 || column < 0 || column > 2) return null;
  return row * 3 + column;
}

export function checkCube(board: Cube, inputHigh: boolean) {
  const path: number[] = [];
  let previous = -1;
  let position = board.findIndex((block) => block?.id === "power");
  while (position >= 0 && !path.includes(position)) {
    const block = board[position];
    if (!block) break;
    path.push(position);
    const next = openPorts(block).flatMap((direction) => {
      const candidate = neighbor(position, direction);
      if (candidate === null || candidate === previous) return [];
      const other = board[candidate];
      return other && openPorts(other).includes(((direction + 2) % 4) as Direction) ? [candidate] : [];
    })[0];
    previous = position;
    position = next ?? -1;
  }
  const sequence = path.map((index) => board[index]?.id).filter((id) => id !== "trace" && id !== "relay");
  const linked = path.length === Object.keys(cubeModules).length && sequence.join(",") === "power,input,logic,output";
  const output = linked && inputHigh;
  return { path, linked, output, reached: path.length };
}
