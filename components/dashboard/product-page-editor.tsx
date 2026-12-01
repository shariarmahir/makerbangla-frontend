"use client";

import { useEffect, useState } from "react";
import { Icon } from "./icon";
import { ImagePicker } from "./image-picker";
import { Btn, Field, input, Spinner, textarea } from "./kit";
import { getProductDetails } from "@/lib/admin/actions/catalog";
import { codeLanguages, type CodeLanguage, type ProductDetailsDraft } from "@/lib/product-details";
import { cn } from "@/lib/utils";

const MAX_CODE = 5;

/**
 * Products → Page content: the product page's Description section (details text, connection diagram, example code).
 * Loads the saved content, then saves the whole record through `onSave`.
 */
export function ProductPageEditor({ slug, name, pending, onSave, onCancel }: { slug: string; name: string; pending: boolean; onSave: (d: ProductDetailsDraft & { slug: string }) => void; onCancel: () => void }) {
  const [draft, setDraft] = useState<ProductDetailsDraft | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    getProductDetails(slug).then((r) => {
      if (!live) return;
      if (r.ok) setDraft(r.data);
      else setError(r.error);
    }).catch(() => live && setError("Couldn't load the page content. Try again."));
    return () => { live = false; };
  }, [slug]);

  if (error) return <p role="alert" className="rounded-xl bg-tile-coral/10 px-4 py-3 text-[13px] font-semibold text-sale">{error}</p>;
  if (!draft) return <p className="flex items-center gap-2 py-6 text-[13px] font-semibold text-subtle"><Spinner className="size-4" /> Loading page content…</p>;

  const set = (patch: Partial<ProductDetailsDraft>) => setDraft({ ...draft, ...patch });
  const setCode = (i: number, patch: Partial<ProductDetailsDraft["code"][number]>) => set({ code: draft.code.map((c, j) => (j === i ? { ...c, ...patch } : c)) });

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ slug, ...draft });
      }}
    >
      <p className="text-[12.5px] leading-relaxed text-subtle">
        This fills the <b className="text-ink">Description</b> section on the {name} product page. Leave a part empty and the page shows a short &ldquo;being prepared&rdquo; note with a WhatsApp help link instead.
      </p>

      <Field label="Product details" hint="Blank line = new paragraph. Start a line with “- ” for a bullet. A short line ending in “:” above bullets becomes a heading.">
        <textarea value={draft.description} onChange={(e) => set({ description: e.target.value })} maxLength={8000} placeholder={"Features:\n- Operating voltage 5 V\n- Range 2 cm to 400 cm\n\nHow it works…"} className={cn(textarea, "min-h-44")} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-[auto_1fr] sm:items-start">
        <Field label="Connection diagram"><ImagePicker name="diagram" value={draft.diagram} onChange={(diagram) => set({ diagram })} /></Field>
        <Field label="Diagram note (optional)" hint="Shown under the diagram, e.g. which pins connect where.">
          <textarea value={draft.diagramNote} onChange={(e) => set({ diagramNote: e.target.value })} maxLength={300} className={textarea} />
          {draft.diagram && <Btn size="sm" className="mt-2" onClick={() => set({ diagram: "" })}>Remove diagram</Btn>}
        </Field>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-[11.5px] font-black tracking-wide text-subtle uppercase">Code examples ({draft.code.length}/{MAX_CODE})</p>
          <Btn size="sm" disabled={draft.code.length >= MAX_CODE} onClick={() => set({ code: [...draft.code, { title: "", language: "arduino", source: "" }] })}><Icon name="plus" className="size-3.5" /> Add code</Btn>
        </div>
        {draft.code.length === 0 && <p className="rounded-xl bg-soft px-4 py-3 text-[12.5px] text-subtle">No code yet. Add an Arduino sketch, MicroPython script or any example your customers need.</p>}
        <div className="space-y-3">
          {draft.code.map((c, i) => (
            <fieldset key={i} className="rounded-xl p-3 ring-1 ring-line">
              <legend className="sr-only">Code example {i + 1}</legend>
              <div className="grid gap-2 sm:grid-cols-[1fr_180px_auto]">
                <input value={c.title} onChange={(e) => setCode(i, { title: e.target.value })} required maxLength={80} placeholder="Title, e.g. Read distance in cm" aria-label={`Code ${i + 1} title`} className={input} />
                <select value={c.language} onChange={(e) => setCode(i, { language: e.target.value as CodeLanguage })} aria-label={`Code ${i + 1} language`} className={input}>
                  {Object.entries(codeLanguages).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
                <Btn size="icon" tone="soft" aria-label={`Remove code ${i + 1}`} onClick={() => set({ code: draft.code.filter((_, j) => j !== i) })}><Icon name="delete" className="size-3.5" /></Btn>
              </div>
              <textarea value={c.source} onChange={(e) => setCode(i, { source: e.target.value })} required maxLength={20_000} spellCheck={false} placeholder="Paste the code here" aria-label={`Code ${i + 1} source`} className={cn(textarea, "mt-2 min-h-40 font-mono text-[12px] whitespace-pre")} />
            </fieldset>
          ))}
        </div>
      </div>

      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Btn onClick={onCancel}>Cancel</Btn>
        <Btn type="submit" tone="primary" disabled={pending}>Save page content</Btn>
      </div>
    </form>
  );
}

