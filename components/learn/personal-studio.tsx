"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { BuildSession } from "@/components/circuit-forge/progress-toolbar";
import { removeProjectCircuit } from "@/components/circuit-forge/workbench-store";
import { labGuides } from "@/lib/data/lab-guides";
import { projectTemplates } from "@/lib/circuit-forge/project-templates";
import { getProduct } from "@/lib/catalog";
import { EquipmentReference } from "./equipment-reference";
import { ProjectShare } from "./project-share";
import { projectStorageKey as key, projectsChanged as changed, projectLimit as limit, studioPath as studio, recipesPath as recipes, readProjects, type Project } from "@/lib/learning-hub/projects";

type LabTemplate = { course: string; experiments: string; parts?: string; reference?: string };

function getSnapshot() {
  try { return localStorage.getItem(key) ?? "[]"; } catch { return "[]"; }
}

function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener(changed, notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(changed, notify);
  };
}

const field = "w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm text-ink";
const button = "inline-flex min-h-11 items-center justify-center rounded-xl px-4 py-2 text-sm font-bold focus-visible:outline-2 focus-visible:outline-brand";
const yellow = `${button} bg-tile-yellow text-ink hover:bg-tile-butter`;
const plain = `${button} border border-line bg-white text-brand-strong hover:border-brand`;

export function PersonalStudio({ editing }: { editing: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const [projectMessage, setProjectMessage] = useState("");
  const raw = useSyncExternalStore(subscribe, getSnapshot, () => "[]");
  const saved = readProjects(raw);
  const requested = params.get("project");
  const project = saved.find(({ id }) => id === requested);
  const department = labGuides.find((guide) => guide.department === params.get("department"));
  const course = department?.labs.find(({ course }) => course === params.get("course"));
  const template = params.get("template");
  const lab = course
    ? { ...course, parts: course.kit.flatMap((slug) => { const product = getProduct(slug); return product ? [product.name] : []; }).join("\n") }
    : template && Object.hasOwn(projectTemplates, template) ? projectTemplates[template as keyof typeof projectTemplates] : undefined;
  const newHref = editing ? recipes : studio;

  function removeProject(item: Project) {
    if (!window.confirm(`Remove “${item.title}” and its saved circuit from this browser?`)) return;

    try {
      const previous = readProjects(localStorage.getItem(key) ?? "[]");
      localStorage.setItem(key, JSON.stringify(previous.filter(({ id }) => id !== item.id)));
    } catch {
      setProjectMessage("Browser storage is unavailable. The project could not be removed.");
      return;
    }

    try {
      removeProjectCircuit(item.id);
      setProjectMessage(`Removed “${item.title}”.`);
    } catch {
      setProjectMessage(`Removed “${item.title}” from your projects. Its circuit data could not be cleared.`);
    }

    window.dispatchEvent(new Event(changed));
    if (item.id === requested) router.replace(newHref);
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <div className={`relative isolate flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-3xl bg-tile-midnight px-5 py-6 text-white sm:px-8 ${editing ? "min-h-52 sm:min-h-60" : ""}`}>
        {editing && <>
          <Image src="/images/learning/circuit-forge.webp" fill alt="" loading="eager" sizes="(min-width: 1280px) 1280px, 100vw" className="-z-20 object-cover object-center" />
          <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-r from-ink via-ink/90 to-ink/35" />
        </>}
        <div className="min-w-0">
          <h1 className="text-[clamp(1.8rem,5vw,3.3rem)] leading-tight font-black tracking-tight">{project?.title ?? (editing ? "Create a recipe" : "Create your own circuit")}</h1>
          <p className="mt-2 max-w-lg text-sm text-white/85">{editing ? "Write your equipment list and build steps, then open the same project in CircuitForge." : "Name a design and build it on your own breadboard. Your projects are saved in this browser."}</p>
        </div>
        {project && <Link href={`${editing ? studio : recipes}?project=${project.id}`} className={yellow}>{editing ? "Open in CircuitForge" : "Edit recipe"}</Link>}
      </div>

      {(editing || !project) && <ProjectEditor key={project?.id ?? lab?.course ?? "new"} project={project} editing={editing} lab={lab} />}
      {!editing && <EquipmentReference />}

      {!editing && project && (
        <>
          {(project.goal || project.parts || project.steps) && <details className="rounded-2xl border border-line bg-soft px-4 py-3 text-sm">
            <summary className="cursor-pointer font-bold text-ink">Build recipe</summary>
            {project.goal && <p className="mt-3 whitespace-pre-wrap wrap-anywhere"><strong className="block">Goal</strong>{project.goal}</p>}
            {project.parts && <p className="mt-3 whitespace-pre-wrap wrap-anywhere"><strong className="block">Equipment</strong>{project.parts}</p>}
            {project.steps && <p className="mt-3 whitespace-pre-wrap wrap-anywhere"><strong className="block">Steps</strong>{project.steps}</p>}
          </details>}
          <BuildSession key={project.id} missionId="free-design" projectId={project.id} recommendedMinutes={15} badge="" />
        </>
      )}

      {saved.length > 0 && (
        <section aria-labelledby="saved-learn-projects" className="rounded-2xl border border-line bg-soft p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="saved-learn-projects" className="text-lg font-black text-ink">Your projects</h2>
            {project && <Link href={newHref} className={plain}>{editing ? "New recipe" : "New circuit"}</Link>}
          </div>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {saved.map((item) => (
              <li key={item.id} className="flex min-w-0 items-center rounded-xl border border-line bg-white">
                <Link href={`${newHref}?project=${item.id}`} aria-current={item.id === project?.id ? "page" : undefined} className={`${button} min-w-0 flex-1 justify-start text-brand-strong wrap-anywhere hover:underline`}>{item.title}</Link>
                <ProjectShare item={item} kind={editing ? "recipe" : "circuit"} className={`${button} shrink-0 !px-2 text-brand-strong hover:bg-soft`} />
                <button type="button" aria-label={`Remove ${item.title}`} onClick={() => removeProject(item)} className={`${button} shrink-0 !px-2 text-red-700 hover:bg-red-50`}>Remove</button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p role="status" className={projectMessage ? "text-sm font-medium text-ink" : "sr-only"}>{projectMessage}</p>
    </div>
  );
}

function ProjectEditor({ project, editing, lab }: {
  project?: Project;
  editing: boolean;
  lab?: LabTemplate;
}) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [parts, setParts] = useState(project?.parts ?? lab?.parts ?? "");
  const selected = parts.split("\n").map((line) => line.trim()).filter(Boolean);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const title = String(data.get("title") ?? "").trim().slice(0, 100);
    if (!title) { setMessage("Enter a project name."); return; }
    const previous = readProjects(getSnapshot());
    if (project && !previous.some(({ id }) => id === project.id)) { setMessage("This project is no longer saved on this device."); return; }
    if (!project && previous.length >= limit) { setMessage("You have reached the 40-project limit on this device."); return; }
    const next = {
      id: project?.id ?? crypto.randomUUID(),
      title,
      goal: String(data.get("goal") ?? project?.goal ?? "").trim().slice(0, 300),
      parts: String(data.get("parts") ?? project?.parts ?? "").trim().slice(0, 1000),
      steps: String(data.get("steps") ?? project?.steps ?? "").trim().slice(0, 4000),
    };
    try {
      localStorage.setItem(key, JSON.stringify([next, ...previous.filter(({ id }) => id !== next.id)]));
      window.dispatchEvent(new Event(changed));
      const submitter = (event.nativeEvent as SubmitEvent).submitter;
      const destination = editing && submitter?.getAttribute("value") !== "build" ? recipes : studio;
      router.push(`${destination}?project=${next.id}`);
      setMessage("Saved on this device.");
    } catch { setMessage("Browser storage is unavailable. Your changes are still here. Try saving again."); }
  }

  return (
    <form onSubmit={save} className={`grid items-start gap-4 ${editing ? "lg:grid-cols-[minmax(0,1.22fr)_minmax(0,1fr)]" : "max-w-3xl"}`}>
      <div className="grid min-w-0 gap-4 rounded-[26px] border border-line bg-soft/65 p-5 sm:p-7">
      {lab && <div className="rounded-xl border border-line bg-white p-3 text-sm leading-relaxed text-ink"><strong>{lab.course}</strong><p className="mt-1">{lab.experiments}</p>{lab.reference && <a href={lab.reference} className="mt-2 inline-block font-bold text-brand-strong underline">Developer kit documentation</a>}</div>}
      <label className="grid gap-1.5 font-bold text-ink">Project name
        <input name="title" required maxLength={100} defaultValue={project?.title ?? lab?.course} placeholder="e.g. Bench light controller" className={field} />
      </label>
      {editing && (
        <>
          <label className="grid gap-1.5 font-bold text-ink">Build goal
            <input name="goal" maxLength={300} defaultValue={project?.goal} placeholder="What should the circuit do?" className={field} />
          </label>
          <label className="grid gap-1.5 font-bold text-ink">Equipment
            <textarea name="parts" maxLength={1000} rows={4} value={parts} onChange={(event) => setParts(event.currentTarget.value)} placeholder="Add parts from the library or type your own equipment" className={field} />
          </label>
          <label className="grid gap-1.5 font-bold text-ink">Build steps
            <textarea name="steps" maxLength={4000} rows={7} defaultValue={project?.steps} placeholder={"1. Place the components\n2. Make the connections\n3. Test and record the result"} className={field} />
          </label>
        </>
      )}
      <div className="flex flex-wrap gap-2.5">
        {editing && <button type="submit" value="save" className={plain}>Save recipe</button>}
        <button type="submit" value="build" className={yellow}>{editing ? "Save and build" : "Create circuit"}</button>
      </div>
      <p role="status" className="text-sm font-medium text-ink">{message}</p>
      </div>
      {editing && <div className="min-w-0 rounded-[26px] border border-line bg-white p-5 shadow-sm sm:p-6">
        <EquipmentReference selected={selected} onSelect={(name) => {
          const next = [parts.trim(), name].filter(Boolean).join("\n");
          if (next.length > 1000) setMessage("The equipment list is full. Remove a line before adding another part.");
          else { setParts(next); setMessage(`Added ${name}.`); }
        }} />
      </div>}
    </form>
  );
}
