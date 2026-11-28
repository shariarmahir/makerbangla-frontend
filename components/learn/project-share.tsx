"use client";

import { useId, useRef, useState } from "react";
import { readProjectCircuit } from "@/components/circuit-forge/workbench-store";
import { encodeSharedProject, sharedProjectPath, type SharedProject } from "@/lib/learning-hub/project-sharing";
import type { Project } from "@/lib/learning-hub/projects";
import { ShareOptions } from "./challenges/share-links";

export function ProjectShare({ item, kind, className }: { item: Project; kind: SharedProject["kind"]; className: string }) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [result, setResult] = useState<{ path: string } | { error: string } | null>(null);

  async function open() {
    setResult(null);
    dialog.current?.showModal();
    try {
      const { id: projectId, ...project } = item;
      const circuit = kind === "circuit" ? readProjectCircuit(projectId) : null;
      const token = await encodeSharedProject({ version: 1, kind, project, circuit });
      setResult({ path: `${sharedProjectPath}#${token}` });
    } catch {
      setResult({ error: "This browser could not create a share link for this project." });
    }
  }

  return (
    <>
      <button type="button" onClick={open} className={className} aria-haspopup="dialog" aria-label={`Share ${item.title}`}>Share</button>
      <dialog ref={dialog} aria-labelledby={id} className="fixed inset-0 m-auto max-h-[85dvh] w-[min(28rem,calc(100%-2rem))] overflow-auto rounded-2xl border border-line bg-white p-5 text-ink shadow-xl backdrop:bg-ink/60 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id={id} className="text-xl font-black">{kind === "recipe" ? "Share recipe" : "Share circuit"}</h2>
          <form method="dialog"><button className="rounded-lg border border-line px-3 py-2 text-sm font-bold">Close</button></form>
        </div>
        <p className="mt-3 break-words text-sm text-ink-2">Anyone with the link can open a copy of <strong>{item.title}</strong>.</p>
        <div className="mt-4">
          {result && "path" in result ? <ShareOptions title={item.title} path={result.path} project /> : <p role="status" className="text-sm">{result?.error ?? "Preparing the link…"}</p>}
        </div>
      </dialog>
    </>
  );
}
