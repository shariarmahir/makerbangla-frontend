"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { removeProjectCircuit, saveProjectCircuit } from "@/components/circuit-forge/workbench-store";
import { decodeSharedProject, type SharedProject } from "@/lib/learning-hub/project-sharing";
import { projectStorageKey, projectsChanged, projectLimit, readProjects, recipesPath, studioPath } from "@/lib/learning-hub/projects";

function subscribeHash(notify: () => void) {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
}

export function SharedProjectViewer() {
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash, () => null);
  return hash === null ? <p role="status">Opening project…</p> : <SharedSnapshot key={hash} token={hash.slice(1)} />;
}

function SharedSnapshot({ token }: { token: string }) {
  const router = useRouter();
  const [snapshot, setSnapshot] = useState<SharedProject | null | undefined>();
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let current = true;
    void decodeSharedProject(token).then((value) => { if (current) setSnapshot(value); });
    return () => { current = false; };
  }, [token]);

  function saveCopy(share: SharedProject) {
    setSaving(true);
    const id = crypto.randomUUID();
    try {
      const previous = readProjects(localStorage.getItem(projectStorageKey) ?? "[]");
      if (previous.length >= projectLimit) {
        setMessage("Your project list is full. Remove a project before saving this copy.");
        setSaving(false);
        return;
      }
      if (share.circuit) saveProjectCircuit(id, share.circuit);
      try {
        localStorage.setItem(projectStorageKey, JSON.stringify([{ ...share.project, id }, ...previous]));
      } catch (error) {
        if (share.circuit) removeProjectCircuit(id);
        throw error;
      }
    } catch {
      setMessage("This browser could not save the project. Try again after freeing browser storage.");
      setSaving(false);
      return;
    }
    window.dispatchEvent(new Event(projectsChanged));
    router.replace(`${share.kind === "recipe" ? recipesPath : studioPath}?project=${id}`);
  }

  if (snapshot === undefined) return <p role="status">Opening project…</p>;
  if (!snapshot) return <><h1 className="text-3xl font-black">Shared project unavailable</h1><p className="mt-3 text-ink-2">Ask the sender to copy and resend the complete project link.</p><Link href="/learn" className="mt-4 inline-block font-bold text-brand-strong underline">Back to the Learning Hub</Link></>;

  const { project, kind, circuit } = snapshot;
  return (
    <>
      <p className="text-sm font-bold text-brand-strong">{kind === "recipe" ? "Shared recipe" : "Shared CircuitForge project"}</p>
      <h1 className="mt-2 text-4xl font-black tracking-tight wrap-anywhere sm:text-5xl">{project.title}</h1>
      <dl className="mt-5 space-y-4 text-ink-2">
        {project.goal && <div><dt className="font-bold text-ink">Build goal</dt><dd className="mt-1 wrap-anywhere">{project.goal}</dd></div>}
        {project.parts && <div><dt className="font-bold text-ink">Equipment</dt><dd className="mt-1 whitespace-pre-wrap wrap-anywhere">{project.parts}</dd></div>}
        {project.steps && <div><dt className="font-bold text-ink">Build steps</dt><dd className="mt-1 whitespace-pre-wrap wrap-anywhere">{project.steps}</dd></div>}
        {circuit && <div><dt className="font-bold text-ink">Breadboard</dt><dd className="mt-1">{circuit.parts.length} components and {circuit.wires.length} wires</dd></div>}
      </dl>
      <button type="button" disabled={saving} onClick={() => saveCopy(snapshot)} className="mt-6 min-h-11 rounded-xl bg-tile-yellow px-4 text-sm font-bold text-ink hover:bg-tile-butter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60">
        {saving ? "Saving…" : kind === "recipe" ? "Save a recipe copy" : "Save and open in CircuitForge"}
      </button>
      <p role="status" className={message ? "mt-3 text-sm text-ink-2" : "sr-only"}>{message}</p>
    </>
  );
}
