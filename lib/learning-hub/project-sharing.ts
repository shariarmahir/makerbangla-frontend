import { parseCircuit, type Circuit } from "@/lib/circuit-forge/model";
import { parseProjectContent, type ProjectContent } from "./projects";

export const sharedProjectPath = "/learn/projects/shared";
const maxPayload = 32_000;
const maxToken = 45_000;

export type SharedProject = { version: 1; kind: "recipe" | "circuit"; project: ProjectContent; circuit: Circuit | null };

export async function encodeSharedProject(snapshot: SharedProject) {
  const bytes = new TextEncoder().encode(JSON.stringify(snapshot));
  if (bytes.length > maxPayload) throw new Error("Project is too large to share.");
  const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"));
  const compressed = new Uint8Array(await new Response(stream).arrayBuffer());
  return btoa(String.fromCharCode(...compressed)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

export async function decodeSharedProject(token: string): Promise<SharedProject | null> {
  if (!token || token.length > maxToken || !/^[\w-]+$/.test(token)) return null;
  try {
    const bytes = Uint8Array.from(atob(token.replaceAll("-", "+").replaceAll("_", "/")), (char) => char.charCodeAt(0));
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    const reader = stream.getReader();
    const result = new Uint8Array(maxPayload);
    let length = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (length + value.length > maxPayload) { await reader.cancel(); return null; }
      result.set(value, length);
      length += value.length;
    }
    const payload: Partial<SharedProject> | null = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(result.subarray(0, length)));
    if (!payload || payload.version !== 1 || (payload.kind !== "recipe" && payload.kind !== "circuit")) return null;
    const project = parseProjectContent(payload.project);
    const circuit = parseCircuit(payload.circuit);
    return project && (circuit || payload.circuit === null) ? { version: 1, kind: payload.kind, project, circuit } : null;
  } catch { return null; }
}
