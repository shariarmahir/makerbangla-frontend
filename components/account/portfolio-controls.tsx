"use client";

import Link from "next/link";
import { Camera, Trash2 } from "lucide-react";
import { MagicButton } from "@/components/ui/magic-button";
import { startTransition, useActionState, useRef, useState, useSyncExternalStore, useTransition, type FormEvent } from "react";
import { readProjectCircuit } from "@/components/circuit-forge/workbench-store";
import { addPortfolioEvent, addPortfolioProject, changePortfolioStatus, removePortfolioEntry, removePortfolioPhoto, savePortfolioProfile, uploadPortfolioPhoto } from "@/lib/account/portfolio-actions";
import { participationStatuses, statusLabels, type Portfolio, type PortfolioEntry, type PortfolioEvent, type PortfolioResult } from "@/lib/account/portfolio";
import { engineeringPaths, type MemberProfile } from "@/lib/account/profile";
import { encodeSharedProject } from "@/lib/learning-hub/project-sharing";
import { projectStorageKey, projectsChanged, readProjects, recipesPath, studioPath } from "@/lib/learning-hub/projects";

const field = "min-h-11 w-full min-w-0 rounded-xl border border-line bg-white px-3 py-2 text-base font-medium text-ink focus-visible:outline-2 focus-visible:outline-brand";
const button = "inline-flex min-h-11 items-center justify-center rounded-xl px-3.5 py-2 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50";
const accent = `${button} bg-tile-yellow text-ink hover:bg-tile-butter`;
const plain = `${button} border border-line bg-white text-brand-strong hover:border-brand`;
const label = "grid min-w-0 gap-1.5 text-sm font-bold text-ink";

function Feedback({ result }: { result: PortfolioResult }) {
  if (result?.error) return <p role="alert" className="text-sm font-semibold text-sale">{result.error}</p>;
  return <p role="status" className={result?.message ? "text-sm font-semibold text-brand-strong" : "sr-only"}>{result?.message}</p>;
}

/** Owner-only portrait photo controls, pinned to the portrait card. Picking a file uploads it straight away. */
export function PortfolioPhoto({ hasPhoto }: { hasPhoto: boolean }) {
  const [uploaded, upload, uploading] = useActionState(uploadPortfolioPhoto, null);
  const [removed, remove, removing] = useActionState(async () => removePortfolioPhoto(), null);
  const form = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const result = removing ? null : uploading ? null : (uploaded ?? removed);
  return (
    <div className="absolute top-4 right-4 z-20 flex flex-col items-end gap-2">
      <div className="flex gap-2">
        <form ref={form} action={upload}>
          <input ref={input} type="file" name="photo" accept="image/png,image/jpeg,image/webp,image/avif" aria-label="Portrait photo" className="sr-only" tabIndex={-1} onChange={(e) => e.currentTarget.files?.length && form.current?.requestSubmit()} />
          <MagicButton type="button" variant="light" size="sm" disabled={uploading || removing} onClick={() => input.current?.click()}>
            <Camera className="size-4" /> {uploading ? "Uploading…" : hasPhoto ? "Change photo" : "Add photo"}
          </MagicButton>
        </form>
        {hasPhoto && (
          <form action={remove}>
            <MagicButton type="submit" variant="light" size="sm" disabled={uploading || removing} aria-label="Remove photo">
              <Trash2 className="size-4" />
            </MagicButton>
          </form>
        )}
      </div>
      {result?.error && <p role="alert" className="max-w-56 rounded-lg bg-white/95 px-2.5 py-1.5 text-right text-[12px] font-semibold text-sale shadow">{result.error}</p>}
      <p role="status" className="sr-only">{uploading ? "Uploading photo" : result?.message}</p>
    </div>
  );
}

export function PortfolioEditor({ member, portfolio }: { member: Pick<MemberProfile, "name" | "path" | "discipline">; portfolio: Pick<Portfolio, "headline" | "bio" | "skills" | "published"> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [result, save, pending] = useActionState(savePortfolioProfile, null);
  return (
    <>
      <button type="button" aria-haspopup="dialog" className={accent} onClick={() => dialog.current?.showModal()}>Edit profile</button>
      <dialog ref={dialog} aria-labelledby="portfolio-editor-title" className="fixed inset-0 m-auto max-h-[88dvh] w-[min(45rem,calc(100%-2rem))] overflow-auto rounded-3xl border border-line bg-white p-5 text-ink shadow-2xl backdrop:bg-ink/70 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="portfolio-editor-title" className="text-2xl font-black">Edit your profile</h2>
          <form method="dialog"><button className={plain}>Close</button></form>
        </div>
        <form action={save} onSubmit={(event) => { event.preventDefault(); const data = new FormData(event.currentTarget); startTransition(() => save(data)); }} className="mt-4 grid gap-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={label}>Display name<input name="name" defaultValue={member.name} required minLength={2} maxLength={80} autoComplete="name" className={field} /></label>
            <label className={label}>Role<select name="path" defaultValue={member.path} className={field}>{Object.entries(engineeringPaths).map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select></label>
          </div>
          <label className={label}>Engineering field<input name="discipline" defaultValue={member.discipline ?? ""} maxLength={80} className={field} /></label>
          <label className={label}>Headline<input name="headline" defaultValue={portfolio.headline} maxLength={110} placeholder="e.g. Embedded systems student building assistive devices" className={field} /></label>
          <label className={label}>About<textarea name="bio" defaultValue={portfolio.bio} maxLength={1000} rows={4} placeholder="Tell visitors what you build and what you’re learning." className={field} /></label>
          <label className={label}>Skills<input name="skills" defaultValue={portfolio.skills.join(", ")} maxLength={408} placeholder="e.g. Arduino, Sensor calibration, PCB design" aria-describedby="portfolio-skills-hint" className={field} /><span id="portfolio-skills-hint" className="font-normal text-subtle">Separate up to 12 skills with commas.</span></label>
          <div className="rounded-2xl border border-line bg-soft p-4">
            <label className="flex items-center gap-2 text-sm font-bold text-ink"><input type="checkbox" name="published" defaultChecked={portfolio.published} className="size-4 accent-brand" /> Make portfolio public</label>
            <p className="mt-2 text-sm leading-relaxed text-ink-2">Anyone with your link can view your bio, project snapshots, participation and activity. Your sign-in email stays private.</p>
          </div>
          <Feedback result={result} />
          <button className={`${accent} justify-self-start`} disabled={pending}>{pending ? "Saving…" : "Save profile"}</button>
        </form>
      </dialog>
    </>
  );
}

function subscribeToProjects(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener(projectsChanged, notify);
  return () => { window.removeEventListener("storage", notify); window.removeEventListener(projectsChanged, notify); };
}

function readProjectData() {
  try { return localStorage.getItem(projectStorageKey) ?? "[]"; } catch { return "[]"; }
}

export function PortfolioProjectPicker() {
  const raw = useSyncExternalStore(subscribeToProjects, readProjectData, () => null);
  const [kind, setKind] = useState<"recipe" | "circuit">("recipe");
  const [result, setResult] = useState<PortfolioResult>(null);
  const [pending, start] = useTransition();
  const saved = raw === null ? [] : readProjects(raw).filter((item) => kind === "recipe" || Boolean(readProjectCircuit(item.id)?.parts.length));

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const selected = new FormData(event.currentTarget).get("project");
    const item = saved.find(({ id }) => id === selected);
    if (!item) return setResult({ error: "Choose a saved project." });
    const { id, ...project } = item;
    setResult(null);
    start(async () => {
      try {
        const snapshot = await encodeSharedProject({ version: 1, kind, project, circuit: kind === "circuit" ? readProjectCircuit(id) : null });
        setResult(await addPortfolioProject({ kind, id, snapshot }));
      } catch {
        setResult({ error: "This project could not be added. Reopen it and try again." });
      }
    });
  }

  return (
    <div className="rounded-2xl border border-line bg-soft/65 p-4 sm:p-5">
      <h3 className="text-base font-black text-ink">Add a saved project</h3>
      <form onSubmit={add} className="mt-3 grid items-end gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_auto]">
        <label className={label}>Project type<select value={kind} onChange={(e) => { setKind(e.currentTarget.value === "circuit" ? "circuit" : "recipe"); setResult(null); }} className={field}><option value="recipe">Circuit recipe</option><option value="circuit">CircuitForge design</option></select></label>
        <label className={label}>Saved on this device<select key={kind} name="project" required disabled={!saved.length} defaultValue="" className={field}>
          <option value="" disabled>{raw === null ? "Loading projects…" : saved.length ? "Choose a project" : "No saved projects of this type"}</option>
          {saved.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
        </select></label>
        <button className={accent} disabled={pending || !saved.length}>{pending ? "Adding…" : "Add to portfolio"}</button>
      </form>
      <div className="mt-3"><Feedback result={result} /></div>
      <p className="mt-2 text-sm text-ink-2">Adding work saves a copy. Add the same project again to update that copy.</p>
      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm font-bold text-brand-strong"><Link href={recipesPath} className="inline-flex min-h-10 items-center hover:underline">Create a recipe</Link><Link href={studioPath} className="inline-flex min-h-10 items-center hover:underline">Open CircuitForge</Link></div>
    </div>
  );
}

function StatusOptions() {
  return participationStatuses.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>);
}

export function PortfolioEventPicker({ events }: { events: PortfolioEvent[] }) {
  const [result, save, pending] = useActionState(addPortfolioEvent, null);
  return (
    <div className="rounded-2xl border border-line bg-soft/65 p-4 sm:p-5">
      <h3 className="text-base font-black text-ink">Add a challenge or competition</h3>
      <p className="mt-1 text-sm text-ink-2">Record your participation here. Register separately with Makerbangla or the event organizer.</p>
      <form action={save} className="mt-3 grid items-end gap-3 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_auto]">
        <label className={label}>Event<select name="event" required defaultValue="" className={field}>
          <option value="" disabled>Choose an event</option>
          <optgroup label="Makerbangla team challenges">{events.filter(({ kind }) => kind === "challenge").map(({ id, title }) => <option key={id} value={`challenge:${id}`}>{title}</option>)}</optgroup>
          <optgroup label="Competitions">{events.filter(({ kind }) => kind === "competition").map(({ id, title }) => <option key={id} value={`competition:${id}`}>{title}</option>)}</optgroup>
        </select></label>
        <label className={label}>Participation status<select name="status" defaultValue="interested" className={field}><StatusOptions /></select></label>
        <button className={accent} disabled={pending}>{pending ? "Saving…" : "Add participation"}</button>
      </form>
      <div className="mt-3"><Feedback result={result} /></div>
    </div>
  );
}

export function PortfolioEntryControls({ entry }: { entry: PortfolioEntry }) {
  const [result, update, saving] = useActionState(changePortfolioStatus.bind(null, entry.id), null);
  const [removeResult, setRemoveResult] = useState<PortfolioResult>(null);
  const [removing, start] = useTransition();

  function remove() {
    if (!window.confirm(`Remove “${entry.title}” and its activity from your portfolio?`)) return;
    start(async () => setRemoveResult(await removePortfolioEntry(entry.id)));
  }

  return (
    <div className="mt-3 grid gap-2 border-t border-line pt-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        {entry.status && <form action={update} className="flex flex-wrap items-end gap-2">
          <label className={label}>Update status<select key={entry.status} name="status" defaultValue={entry.status} className={field}><StatusOptions /></select></label>
          <button className={plain} disabled={saving || removing}>{saving ? "Saving…" : "Save status"}</button>
        </form>}
        <button type="button" onClick={remove} disabled={removing || saving} aria-label={`Remove ${entry.title} from portfolio`} className={`${button} ml-auto text-sale hover:bg-red-50`}>{removing ? "Removing…" : "Remove"}</button>
      </div>
      <Feedback result={removeResult ?? result} />
    </div>
  );
}
