import type { Metadata } from "next";
import Link from "next/link";
import { businessAddress, generalPolicyInfo, policies, policiesEffective, type PolicyBlock } from "@/lib/data/policies";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Policies — Privacy, Terms, Delivery, Returns & More",
  description: `${site.name} privacy policy, terms & conditions, shipping, returns and refunds, warranty, payment, safety, open-source licensing, copyright and technical support policies.`,
  alternates: { canonical: "/policies" },
};

function Block({ block }: { block: PolicyBlock }) {
  if (typeof block === "string") return <p>{block}</p>;
  if ("steps" in block) return <ol className="ml-5 list-decimal space-y-1">{block.steps.map((s) => <li key={s}>{s}</li>)}</ol>;
  return (
    <div>
      {"group" in block && <p className="font-semibold text-ink">{block.group}</p>}
      <ul className="mt-1.5 ml-5 list-disc space-y-1">{block.list.map((item) => <li key={item}>{item}</li>)}</ul>
    </div>
  );
}

export default function PoliciesPage() {
  return (
    <div className="container-x py-8 sm:py-12">
      <nav aria-label="Breadcrumb" className="mb-4 text-[11.5px] text-subtle">
        <Link href="/" className="hover:text-ink">Home</Link> <span aria-hidden>/</span> <span className="text-ink">Policies</span>
      </nav>
      <h1 className="text-2xl font-black tracking-tight sm:text-4xl">{site.name} policies</h1>
      <p className="mt-2 text-[12.5px] text-subtle">Effective {policiesEffective} · {site.domain}</p>

      <div className="mt-8 grid gap-10 lg:grid-cols-[260px_1fr] lg:gap-14">
        <nav aria-label="Policies" className="lg:sticky lg:top-24 lg:self-start">
          <ol className="grid gap-1 rounded-2xl border border-line bg-white p-3 text-[13px] font-bold sm:grid-cols-2 lg:grid-cols-1">
            {policies.map((p) => (
              <li key={p.id}>
                <a href={`#${p.id}`} className="flex gap-2.5 rounded-lg px-2.5 py-2 text-ink-2 hover:bg-soft hover:text-brand-strong">
                  <span className="tabular-nums text-brand">{p.number}</span> {p.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="min-w-0 max-w-3xl space-y-14 text-[14px] leading-relaxed text-ink-2 [&_a]:text-brand-strong [&_a]:underline">
          {policies.map((p) => (
            <article key={p.id} id={p.id} aria-labelledby={`${p.id}-title`} className="scroll-mt-28">
              <h2 id={`${p.id}-title`} className="border-b border-line pb-3 text-xl font-black tracking-tight text-ink sm:text-2xl">
                <span className="mr-2 text-brand tabular-nums">{p.number}</span>{p.title}
              </h2>
              <div className="mt-5 space-y-6">
                {p.sections.map((s, i) => (
                  <section key={s.heading}>
                    <h3 className="mb-2 text-[15.5px] font-bold text-ink">{i + 1}. {s.heading}</h3>
                    <div className="space-y-2.5">{s.blocks.map((b, j) => <Block key={j} block={b} />)}</div>
                  </section>
                ))}
              </div>
            </article>
          ))}

          <section aria-labelledby="general-title" className="rounded-2xl bg-soft p-5 sm:p-6">
            <h2 id="general-title" className="text-lg font-black text-ink">General policy information</h2>
            <div className="mt-3 space-y-2.5">{generalPolicyInfo.map((t) => <p key={t}>{t}</p>)}</div>
            <dl className="mt-4 grid gap-x-6 gap-y-1.5 text-[13.5px] sm:grid-cols-[max-content_1fr]">
              <dt className="font-bold text-ink">Business name</dt><dd>{site.name}</dd>
              <dt className="font-bold text-ink">Website</dt><dd><a href={site.url}>{site.url}</a></dd>
              <dt className="font-bold text-ink">Official email</dt><dd><a href={`mailto:${site.email}`}>{site.email}</a></dd>
              <dt className="font-bold text-ink">Business address</dt><dd>{businessAddress}</dd>
              <dt className="font-bold text-ink">Phone</dt><dd><a href={`tel:${site.phoneIntl}`}>{site.phone}</a></dd>
            </dl>
            <p className="mt-4 font-bold text-ink">{site.name} — Let&apos;s Make for a Better World.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
