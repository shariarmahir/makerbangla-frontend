import { parseCircuit, type Circuit } from "@/lib/circuit-forge/model";

const maximumHistory = 30;
const maximumSaveSize = 16_000;

type Snapshot = {
  circuit: Circuit;
  past: Circuit[];
  future: Circuit[];
};

function getStorageKey(scope: string) {
  return `makerbangla.circuit-forge.v1.${scope}`;
}

export function removeProjectCircuit(projectId: string) {
  window.localStorage.removeItem(getStorageKey(`project.${projectId}`));
}

function readCircuit(storageKey: string) {
  try {
    const raw = window.localStorage.getItem(storageKey);
    return raw && raw.length <= maximumSaveSize ? parseCircuit(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function readProjectCircuit(projectId: string) {
  return readCircuit(getStorageKey(`project.${projectId}`));
}

export function saveProjectCircuit(projectId: string, circuit: Circuit) {
  window.localStorage.setItem(getStorageKey(`project.${projectId}`), JSON.stringify(circuit));
}

export function createWorkbenchStore(missionId: string, starter: Circuit, projectId?: string) {
  const storageKey = getStorageKey(projectId ? `project.${projectId}` : missionId);
  const initial: Snapshot = { circuit: starter, past: [], future: [] };
  const listeners = new Set<() => void>();
  let snapshot: Snapshot | undefined;

  function getSnapshot() {
    if (snapshot) return snapshot;
    const circuit = readCircuit(storageKey);
    return snapshot = circuit ? { ...initial, circuit } : initial;
  }

  function publish(next: Snapshot) {
    snapshot = next;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next.circuit));
    } catch {
      // Keep the live circuit in memory even when it cannot be saved.
    }
    listeners.forEach((notify) => notify());
  }

  return {
    getSnapshot,
    getServerSnapshot: () => initial,
    subscribe(notify: () => void) {
      listeners.add(notify);
      return () => { listeners.delete(notify); };
    },
    change(edit: (circuit: Circuit) => Circuit) {
      const { circuit, past } = getSnapshot();
      const next = edit(circuit);
      if (next === circuit) return false;
      publish({ circuit: next, past: [...past, circuit].slice(-maximumHistory), future: [] });
      return true;
    },
    undo() {
      const { circuit, past, future } = getSnapshot();
      const previous = past.at(-1);
      if (previous) publish({ circuit: previous, past: past.slice(0, -1), future: [circuit, ...future] });
    },
    redo() {
      const { circuit, past, future } = getSnapshot();
      const next = future[0];
      if (next) publish({ circuit: next, past: [...past, circuit], future: future.slice(1) });
    },
  };
}
