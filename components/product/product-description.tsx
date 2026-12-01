import Image from "next/image";
import { Code2, FileText, MessageCircle, Workflow } from "lucide-react";
import { codeLanguages, descriptionBlocks, type ProductDetails } from "@/lib/product-details";
import { whatsappLink } from "@/lib/site";
import { CopyCode } from "./copy-code";

const h3 = "flex items-center gap-2 text-[15px] font-extrabold tracking-tight text-ink";

/** Shown while a part of the page content hasn't been written yet: a real way to get help, not filler. */
function Pending({ text, product }: { text: string; product: string }) {
  return (
    <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-soft px-4 py-3 text-[13px] text-subtle">
      {text}
      <a href={whatsappLink(`Hi! I need help with the ${product}.`)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold text-brand-strong hover:underline">
        <MessageCircle aria-hidden className="size-3.5" /> Ask us on WhatsApp
      </a>
    </p>
  );
}

/**
 * Product page → Description: product details, connection diagram and example code. Content comes from the dashboard
 * (Products → Page content); parts that aren't written yet fall back to the summary or a help link.
 */
export function ProductDescription({ name, summary, details }: { name: string; summary: string; details: ProductDetails }) {
  const blocks = descriptionBlocks(details.description ?? "");
  const code = details.code ?? [];
  const parts = [
    { id: "details", label: "Product details" },
    { id: "diagram", label: "Connection diagram" },
    { id: "code", label: code.length > 1 ? "Example code" : "Code" },
  ];

  return (
    <section aria-labelledby="description" className="mt-12 rounded-2xl border border-line bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
        <h2 id="description" className="text-[18px] font-black tracking-tight">Description</h2>
        <nav aria-label="Description sections" className="flex flex-wrap gap-1.5 text-[12px] font-bold">
          {parts.map((p) => (
            <a key={p.id} href={`#${p.id}`} className="rounded-full bg-soft px-3 py-1.5 text-ink-2 hover:bg-tile-sky/60 hover:text-brand-strong">{p.label}</a>
          ))}
        </nav>
      </div>

      <div className="divide-y divide-line">
        <div id="details" className="scroll-mt-28 px-5 py-6 sm:px-6">
          <h3 className={h3}><FileText aria-hidden className="size-4 text-brand-strong" /> Product details</h3>
          <div className="mt-3 max-w-3xl space-y-3 text-[14px] leading-relaxed text-ink-2">
            {blocks.length ? blocks.map((b, i) =>
              b.kind === "ul" ? <ul key={i} className="ml-5 list-disc space-y-1">{b.items.map((item, j) => <li key={j}>{item}</li>)}</ul>
              : b.kind === "h" ? <p key={i} className="pt-1 font-bold text-ink">{b.text}</p>
              : <p key={i}>{b.text}</p>,
            ) : <p>{summary}</p>}
          </div>
        </div>

        <div id="diagram" className="scroll-mt-28 px-5 py-6 sm:px-6">
          <h3 className={h3}><Workflow aria-hidden className="size-4 text-brand-strong" /> Connection diagram</h3>
          {details.diagram ? (
            <figure className="mt-4">
              <a href={details.diagram} target="_blank" rel="noopener" className="block overflow-hidden rounded-xl border border-line bg-white" aria-label={`Open the ${name} connection diagram in full size`}>
                <Image src={details.diagram} alt={`${name} connection diagram`} width={1600} height={1000} sizes="(min-width:1280px) 1200px, 100vw" className="h-auto w-full object-contain" />
              </a>
              {details.diagramNote && <figcaption className="mt-2 text-[13px] text-subtle">{details.diagramNote}</figcaption>}
            </figure>
          ) : <Pending text="The wiring diagram for this product is being prepared." product={name} />}
        </div>

        <div id="code" className="scroll-mt-28 px-5 py-6 sm:px-6">
          <h3 className={h3}><Code2 aria-hidden className="size-4 text-brand-strong" /> {code.length > 1 ? "Example code" : "Code"}</h3>
          {code.length ? (
            <div className="mt-4 space-y-4">
              {code.map((c, i) => (
                <figure key={i} className="overflow-hidden rounded-xl bg-tile-midnight">
                  <figcaption className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2.5">
                    <span className="min-w-0 text-[13px] font-bold text-white">{c.title} <span className="ml-1.5 font-semibold text-white/60">{codeLanguages[c.language] ?? c.language}</span></span>
                    <CopyCode source={c.source} label={c.title} />
                  </figcaption>
                  <pre data-lenis-prevent className="max-h-[32rem] overflow-auto p-4 text-[12.5px] leading-relaxed text-white/90"><code>{c.source}</code></pre>
                </figure>
              ))}
            </div>
          ) : <Pending text="Example code for this product is being prepared." product={name} />}
        </div>
      </div>
    </section>
  );
}
