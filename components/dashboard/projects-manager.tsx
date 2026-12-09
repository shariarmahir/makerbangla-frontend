"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { deleteProject, getProject, restoreImportedProjects, saveProject, setProjectFlags } from "@/lib/admin/actions/projects";
import { projectLevels, projectLimits as L, projectPath, type MakerProject } from "@/lib/maker-projects/types";
import { codeLanguages, type CodeLanguage } from "@/lib/product-details";
import { cn } from "@/lib/utils";
import { Icon } from "./icon";
import { ImagePicker } from "./image-picker";
import { Btn, ConfirmButton, Field, input, Modal, textarea, useAction } from "./kit";
import { Pill } from "./ui";

export type ProjectRow = { slug: string; title: string; category: string; cover: string; steps: number; published: boolean; featured: boolean; imported: boolean };
type ProductOption = { slug: string; name: string };

type DraftStep = { key: string; fresh: boolean; title: string; body: string; images: string[]; video: string; code: { title: string; language: CodeLanguage; source: string }[] };
type Draft = Omit<MakerProject, "steps" | "hours" | "video" | "level" | "safety" | "publishedAt"> & { steps: DraftStep[]; hours: string; video: string; level: string; safety: string; publishedAt: string };

const key = () => crypto.randomUUID();
const blankStep = (): DraftStep => ({ key: key(), fresh: true, title: "", body: "", images: [], video: "", code: [] });
const blank = (): Draft => ({
  slug: "", title: "", summary: "", category: "", cover: "", gallery: [], intro: "", supplies: "", parts: [], steps: [blankStep()],
  hours: "", video: "", level: "", safety: "", publishedAt: "", featured: false, published: false,
});
const toDraft = (project: MakerProject): Draft => ({
  ...project,
  intro: project.intro ?? "", supplies: project.supplies ?? "", gallery: project.gallery ?? [], parts: project.parts ?? [],
  hours: project.hours ? String(project.hours) : "", video: project.video ?? "", level: project.level ?? "", safety: project.safety ?? "", publishedAt: project.publishedAt ?? "",
  steps: project.steps.map((step) => ({ key: key(), fresh: false, title: step.title, body: step.body ?? "", images: step.images ?? [], video: step.video ?? "", code: step.code ?? [] })),
});

const statusFilters = { all: "All", published: "Published", hidden: "Hidden", featured: "Featured" } as const;
const PAGE = 20;

/** Image list editor: existing pictures plus one empty picker that adds a new one. */
function ImageList({ images, max, onChange }: { images: string[]; max: number; onChange: (next: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-3">
      {images.map((src, index) => (
        <ImagePicker key={`${src}-${index}`} name="" value={src} onChange={(value) => onChange(value ? images.map((item, i) => (i === index ? value : item)) : images.filter((_, i) => i !== index))} />
      ))}
      {images.length < max && <ImagePicker key={images.length} name="" value="" onChange={(value) => value && onChange([...images, value])} />}
    </div>
  );
}

export function ProjectsManager({ projects, products, removed }: { projects: ProjectRow[]; products: ProductOption[]; removed: number }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<keyof typeof statusFilters>("all");
  const [shown, setShown] = useState(PAGE);
  const [partPick, setPartPick] = useState("");
  const { pending, exec } = useAction();
  const loader = useAction();
  const categories = [...new Set(projects.map(({ category }) => category))].sort();
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const visible = projects.filter((project) =>
    (status === "all" || (status === "published" && project.published) || (status === "hidden" && !project.published) || (status === "featured" && project.featured)) &&
    words.every((word) => `${project.title} ${project.category}`.toLowerCase().includes(word)));

  const patch = (change: Partial<Draft>) => setDraft((current) => (current ? { ...current, ...change } : current));
  const patchStep = (index: number, change: Partial<DraftStep>) => setDraft((current) => current && { ...current, steps: current.steps.map((step, i) => (i === index ? { ...step, ...change } : step)) });
  const moveStep = (index: number, by: number) => setDraft((current) => {
    if (!current) return current;
    const steps = [...current.steps];
    const target = index + by;
    if (target < 0 || target >= steps.length) return current;
    [steps[index], steps[target]] = [steps[target], steps[index]];
    return { ...current, steps };
  });

  function open(slug: string) {
    void loader.exec(() => getProject({ slug })).then((result) => {
      if (result.ok) setDraft(toDraft(result.data));
    });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    const published = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "publish";
    const { steps, hours, video, level, safety, publishedAt, slug, ...rest } = draft;
    const payload = {
      ...rest,
      slug: slug || undefined,
      hours: hours ? Number(hours) : undefined,
      video: video || undefined,
      level: level || undefined,
      safety: safety || undefined,
      publishedAt: publishedAt || undefined,
      published,
      steps: steps.map(({ title, body, images, video: stepVideo, code }) => ({ title, body, images, video: stepVideo || undefined, code: code.length ? code : undefined })),
    };
    void exec(() => saveProject(payload), published ? "Project is live" : "Draft saved").then((result) => {
      if (result.ok) setDraft(null);
    });
  }

  return (
    <section className="rounded-2xl border border-line bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-ink">Maker projects</h2>
          <p className="mt-1 text-sm text-ink-2">Complete builds shown at Learning Hub → Maker projects. Create, edit, hide, feature or delete any project.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {removed > 0 && <Btn tone="soft" disabled={pending} onClick={() => void exec(() => restoreImportedProjects(), "Deleted projects restored")}>Restore deleted · {removed}</Btn>}
          <Btn tone="primary" onClick={() => setDraft(blank())}><Icon name="plus" className="size-4" /> Create project</Btn>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <input type="search" className={cn(input, "max-w-xs")} placeholder="Search projects" value={query} maxLength={80} onChange={(event) => { setQuery(event.currentTarget.value); setShown(PAGE); }} aria-label="Search projects" />
        <div className="flex flex-wrap gap-1" role="group" aria-label="Filter by status">
          {Object.entries(statusFilters).map(([value, label]) => (
            <Btn key={value} size="sm" tone={status === value ? "primary" : "soft"} aria-pressed={status === value} onClick={() => { setStatus(value as keyof typeof statusFilters); setShown(PAGE); }}>{label}</Btn>
          ))}
        </div>
        <p className="ml-auto text-[12.5px] font-semibold text-subtle">{visible.length} of {projects.length}</p>
      </div>

      <ul className="mt-3 divide-y divide-line">
        {visible.slice(0, shown).map((project) => (
          <li key={project.slug} className="flex flex-wrap items-center gap-3 py-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- small dashboard thumbnail */}
            <img src={project.cover} alt="" loading="lazy" className="size-14 shrink-0 rounded-xl bg-soft object-cover ring-1 ring-line" />
            <div className="min-w-0 flex-1 space-y-1">
              {project.published ? <Link className="block truncate font-bold text-brand-strong hover:underline" href={projectPath(project.slug)} target="_blank">{project.title}</Link> : <p className="truncate font-bold">{project.title}</p>}
              <p className="flex flex-wrap items-center gap-2 text-[12px] font-semibold text-subtle">
                <Pill tone={project.published ? "delivered" : "neutral"}>{project.published ? "Published" : "Hidden"}</Pill>
                <span>{project.category}</span><span>· {project.steps} steps</span>{!project.imported && <span>· Created here</span>}
              </p>
            </div>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <Btn size="icon" tone={project.featured ? "accent" : "soft"} aria-label={project.featured ? "Remove from featured" : "Feature this project"} aria-pressed={project.featured} disabled={pending} onClick={() => void exec(() => setProjectFlags({ slug: project.slug, featured: !project.featured }))}>
                <Icon name="sparkles" className="size-3.5" />
              </Btn>
              <Btn size="sm" tone="soft" disabled={pending} onClick={() => void exec(() => setProjectFlags({ slug: project.slug, published: !project.published }), project.published ? "Project hidden" : "Project is live")}>{project.published ? "Hide" : "Publish"}</Btn>
              <Btn size="sm" tone="ghost" disabled={loader.pending} onClick={() => open(project.slug)}>Edit</Btn>
              <ConfirmButton size="icon" label={`Delete ${project.title}`} onConfirm={() => void exec(() => deleteProject({ slug: project.slug }), "Project deleted")} />
            </div>
          </li>
        ))}
      </ul>
      {shown < visible.length && <div className="mt-3 flex justify-center"><Btn tone="soft" onClick={() => setShown((count) => count + PAGE)}>Show more · {visible.length - shown} left</Btn></div>}
      {!visible.length && <p className="mt-3 rounded-xl border border-dashed border-line p-5 text-sm text-ink-2">No projects match.</p>}

      <Modal open={Boolean(draft)} onOpenChange={(isOpen) => { if (!isOpen) setDraft(null); }} title={draft?.slug ? "Edit project" : "Create project"} wide>
        {draft && (
          <form className="grid gap-5" onSubmit={submit}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Project title" className="sm:col-span-2"><input className={input} value={draft.title} onChange={(e) => patch({ title: e.currentTarget.value })} required minLength={3} maxLength={L.title} /></Field>
              <Field label="Category" hint="Used for the filter, e.g. Robots, Arduino, Wearables.">
                <input className={input} list="project-categories" value={draft.category} onChange={(e) => patch({ category: e.currentTarget.value })} required minLength={2} maxLength={L.category} />
                <datalist id="project-categories">{categories.map((item) => <option key={item} value={item} />)}</datalist>
              </Field>
              <Field label="Skill level (optional)">
                <select className={input} value={draft.level} onChange={(e) => patch({ level: e.currentTarget.value })}><option value="">Not set</option>{projectLevels.map((level) => <option key={level}>{level}</option>)}</select>
              </Field>
              <Field label="Build time in hours (optional)"><input className={input} type="number" min={0.5} max={500} step={0.5} value={draft.hours} onChange={(e) => patch({ hours: e.currentTarget.value })} /></Field>
              <Field label="Build date (optional)"><input className={input} type="date" value={draft.publishedAt} onChange={(e) => patch({ publishedAt: e.currentTarget.value })} /></Field>
              <Field label="Main video (optional)" hint="YouTube link or video id." className="sm:col-span-2"><input className={input} value={draft.video} onChange={(e) => patch({ video: e.currentTarget.value })} maxLength={200} placeholder="https://www.youtube.com/watch?v=…" /></Field>
            </div>
            <Field label="Card summary"><textarea className={textarea} rows={2} value={draft.summary} onChange={(e) => patch({ summary: e.currentTarget.value })} required minLength={10} maxLength={L.summary} /></Field>
            <div className="grid gap-4 sm:grid-cols-[auto_1fr]">
              <Field label="Cover picture"><ImagePicker name="" value={draft.cover} onChange={(cover) => patch({ cover })} /></Field>
              <Field label="Gallery (optional)"><ImageList images={draft.gallery} max={L.gallery} onChange={(gallery) => patch({ gallery })} /></Field>
            </div>
            <Field label="Introduction" hint="Blank line = new paragraph · ## Heading · - bullet · 1. numbered · ``` around code."><textarea className={textarea} rows={5} value={draft.intro} onChange={(e) => patch({ intro: e.currentTarget.value })} maxLength={L.intro} /></Field>
            <Field label="Supplies" hint="One item per line, e.g. - Arduino Nano"><textarea className={textarea} rows={5} value={draft.supplies} onChange={(e) => patch({ supplies: e.currentTarget.value })} maxLength={L.supplies} /></Field>

            <div>
              <span className="mb-1.5 block text-[11.5px] font-black tracking-wide text-subtle uppercase">Parts sold by MakerBangla</span>
              <div className="flex flex-wrap items-center gap-2">
                {draft.parts.map((slug) => (
                  <span key={slug} className="inline-flex items-center gap-1.5 rounded-full bg-tile-sky/60 py-1 pr-1 pl-3 text-[12px] font-bold text-tile-navy">
                    {products.find((product) => product.slug === slug)?.name ?? slug}
                    <button type="button" aria-label="Remove part" className="grid size-5 place-items-center rounded-full hover:bg-white" onClick={() => patch({ parts: draft.parts.filter((item) => item !== slug) })}><Icon name="delete" className="size-3" /></button>
                  </span>
                ))}
                <select className={cn(input, "w-auto max-w-72")} value={partPick} aria-label="Add a part" onChange={(e) => { const value = e.currentTarget.value; if (value && !draft.parts.includes(value)) patch({ parts: [...draft.parts, value] }); setPartPick(""); }}>
                  <option value="">Add a part…</option>
                  {products.filter(({ slug }) => !draft.parts.includes(slug)).map(({ slug, name }) => <option key={slug} value={slug}>{name}</option>)}
                </select>
              </div>
            </div>
            <Field label="Safety note (optional)"><textarea className={textarea} rows={2} value={draft.safety} onChange={(e) => patch({ safety: e.currentTarget.value })} maxLength={L.safety} /></Field>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[15px] font-black text-ink">Steps · {draft.steps.length}</h3>
                <Btn size="sm" tone="soft" disabled={draft.steps.length >= L.steps} onClick={() => patch({ steps: [...draft.steps, blankStep()] })}><Icon name="plus" className="size-3.5" /> Add step</Btn>
              </div>
              {draft.steps.map((step, index) => (
                <details key={step.key} open={step.fresh} className="group rounded-2xl bg-soft/70 ring-1 ring-line">
                  <summary className="flex cursor-pointer list-none items-center gap-2 p-3 [&::-webkit-details-marker]:hidden">
                    <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-tile-navy text-[12px] font-black text-tile-yellow">{index + 1}</span>
                    <span className="min-w-0 flex-1 truncate text-[13px] font-bold">{step.title || "New step"}</span>
                    <span className="text-[11.5px] font-semibold text-subtle">{step.images.length} pics</span>
                    <Btn size="icon" tone="ghost" aria-label="Move step up" disabled={index === 0} onClick={(e) => { e.preventDefault(); moveStep(index, -1); }}><Icon name="chevron-up" className="size-3.5" /></Btn>
                    <Btn size="icon" tone="ghost" aria-label="Move step down" disabled={index === draft.steps.length - 1} onClick={(e) => { e.preventDefault(); moveStep(index, 1); }}><Icon name="chevron-down" className="size-3.5" /></Btn>
                    <ConfirmButton size="icon" label={`Delete step ${index + 1}`} onConfirm={() => patch({ steps: draft.steps.filter((_, i) => i !== index) })} />
                  </summary>
                  <div className="grid gap-3 border-t border-line p-3">
                    <Field label="Step title"><input className={input} value={step.title} onChange={(e) => patchStep(index, { title: e.currentTarget.value })} required maxLength={L.stepTitle} /></Field>
                    <Field label="Pictures"><ImageList images={step.images} max={L.stepImages} onChange={(images) => patchStep(index, { images })} /></Field>
                    <Field label="Instructions"><textarea className={textarea} rows={6} value={step.body} onChange={(e) => patchStep(index, { body: e.currentTarget.value })} maxLength={L.stepBody} /></Field>
                    <Field label="Video (optional)"><input className={input} value={step.video} onChange={(e) => patchStep(index, { video: e.currentTarget.value })} maxLength={200} placeholder="YouTube link" /></Field>
                    {step.code.map((code, ci) => (
                      <div key={ci} className="grid gap-2 rounded-xl bg-white p-3 ring-1 ring-line">
                        <div className="flex flex-wrap gap-2">
                          <input className={cn(input, "min-w-0 flex-1")} aria-label="Code title" placeholder="File name, e.g. main.ino" value={code.title} onChange={(e) => patchStep(index, { code: step.code.map((item, i) => (i === ci ? { ...item, title: e.currentTarget.value } : item)) })} required maxLength={80} />
                          <select className={cn(input, "w-auto")} aria-label="Language" value={code.language} onChange={(e) => patchStep(index, { code: step.code.map((item, i) => (i === ci ? { ...item, language: e.currentTarget.value as CodeLanguage } : item)) })}>
                            {Object.entries(codeLanguages).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                          </select>
                          <ConfirmButton size="icon" label="Remove code" onConfirm={() => patchStep(index, { code: step.code.filter((_, i) => i !== ci) })} />
                        </div>
                        <textarea className={cn(textarea, "font-mono text-[12px]")} rows={6} aria-label="Code" value={code.source} onChange={(e) => patchStep(index, { code: step.code.map((item, i) => (i === ci ? { ...item, source: e.currentTarget.value } : item)) })} required maxLength={L.codeSource} spellCheck={false} />
                      </div>
                    ))}
                    {step.code.length < L.code && <Btn size="sm" tone="soft" className="justify-self-start" onClick={() => patchStep(index, { code: [...step.code, { title: "", language: "arduino", source: "" }] })}><Icon name="plus" className="size-3.5" /> Add code</Btn>}
                  </div>
                </details>
              ))}
            </div>

            <label className="flex items-center gap-2 text-[13px] font-bold text-ink"><input type="checkbox" className="size-4 accent-tile-navy" checked={draft.featured} onChange={(e) => patch({ featured: e.currentTarget.checked })} /> Feature this project (shown first in the Learning Hub)</label>
            <div className="sticky bottom-0 -mx-1 flex flex-wrap justify-end gap-2 bg-white px-1 pt-2">
              <Btn type="submit" tone="soft" value="draft" disabled={pending || !draft.cover}>{draft.published ? "Hide and save" : "Save as hidden"}</Btn>
              <Btn type="submit" tone="primary" value="publish" disabled={pending || !draft.cover}>{draft.published ? "Update project" : "Publish project"}</Btn>
            </div>
            {!draft.cover && <p className="text-right text-[12px] font-semibold text-sale">Add a cover picture to save.</p>}
          </form>
        )}
      </Modal>
    </section>
  );
}
