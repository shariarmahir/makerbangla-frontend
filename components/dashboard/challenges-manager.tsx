"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ShareLinks } from "@/components/learn/challenges/share-links";
import { deleteChallenge, saveChallenge } from "@/lib/admin/actions/challenges";
import { canShareCompetition, challengeEntryOptions, competitionPath, competitions, teamChallengePath, type ManagedChallenge } from "@/lib/challenges/catalog";
import { Btn, ConfirmButton, Field, input, Modal, textarea, useAction } from "./kit";
import { Pill } from "./ui";

const blank = {
  slug: "", title: "", track: "", summary: "", product: "breadboard-830", tone: "sky", level: "Beginner",
  audience: "", teamSize: "", duration: "", entry: challengeEntryOptions[0], rewards: "", brief: "",
  deliverables: [], criteria: [], equipment: [], published: false,
} satisfies ManagedChallenge;

const fields = [
  ["title", "Challenge name", 100], ["track", "Engineering track", 75], ["audience", "Who can enter", 100],
  ["teamSize", "Team size", 50], ["duration", "Time to complete", 50], ["rewards", "Rewards (optional)", 250],
] as const;

type ProductOption = { slug: string; name: string };

export function ChallengesManager({ challenges, products }: { challenges: ManagedChallenge[]; products: ProductOption[] }) {
  const [edit, setEdit] = useState<ManagedChallenge | null>(null);
  const { pending, exec } = useAction();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!edit) return;
    const form = new FormData(event.currentTarget);
    const lines = (name: string) => String(form.get(name) ?? "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    const criteria = lines("criteria").map((line) => {
      const match = /^(\d{1,3})\s+(.+)$/.exec(line);
      return { label: match?.[2] ?? "", weight: Number(match?.[1]) };
    });
    const published = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "publish";
    const data = Object.fromEntries(form);
    void exec(() => saveChallenge({ ...data, slug: edit.slug || undefined, deliverables: lines("deliverables"), criteria, equipment: [...edit.equipment], published }), published ? "Challenge is live" : "Draft saved").then((result) => {
      if (result.ok) setEdit(null);
    });
  }

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-line bg-white p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-black text-ink">MakerBangla team challenges</h2>
            <p className="mt-1 text-sm text-ink-2">Prepare a brief, set entry terms and rewards, and publish it to the Learning Hub.</p>
          </div>
          <Btn tone="primary" onClick={() => setEdit(blank)}>Create challenge</Btn>
        </div>
        <ul className="mt-4 divide-y divide-line">
          {challenges.map((item) => (
            <li key={item.slug} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div className="min-w-0 space-y-1">
                {item.published ? <Link className="block font-bold text-brand-strong hover:underline" href={teamChallengePath(item.slug)}>{item.title}</Link> : <p className="font-bold">{item.title}</p>}
                <Pill tone={item.published ? "delivered" : "neutral"}>{item.published ? "Published" : "Draft"}</Pill>
              </div>
              <div className="ml-auto flex flex-wrap items-center gap-2">
                <Btn size="sm" tone="soft" onClick={() => setEdit(item)}>Edit</Btn>
                <ConfirmButton size="icon" label={`Delete ${item.title}`} onConfirm={() => void exec(() => deleteChallenge({ slug: item.slug }), "Challenge deleted")} />
                {item.published && <ShareLinks title={item.title} path={teamChallengePath(item.slug)} />}
              </div>
            </li>
          ))}
          {!challenges.length && <li className="py-3 text-sm text-ink-2">No challenges yet. Create the first one.</li>}
        </ul>
      </section>
      <section className="rounded-2xl border border-line bg-white p-4 sm:p-6">
        <h2 className="text-xl font-black text-ink">Shareable competitions</h2>
        <ul className="mt-3 divide-y divide-line">
          {competitions.filter(({ slug }) => canShareCompetition(slug)).map(({ slug, title }) => (
            <li key={slug} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <Link className="font-bold text-brand-strong hover:underline" href={competitionPath(slug)}>{title}</Link>
              <ShareLinks title={title} path={competitionPath(slug)} className="ml-auto" />
            </li>
          ))}
        </ul>
      </section>
      <Modal open={Boolean(edit)} onOpenChange={(open) => { if (!open) setEdit(null); }} title={edit?.slug ? "Edit challenge" : "Create challenge"} wide>
        {edit && <form key={edit.slug} className="grid gap-4" onSubmit={submit}>
          <div className="grid gap-3 sm:grid-cols-2">
            {fields.map(([name, label, length]) => <Field key={name} label={label}><input className={input} name={name} defaultValue={edit[name]} required={name !== "rewards"} maxLength={length} /></Field>)}
            <Field label="Entry terms"><select className={input} name="entry" defaultValue={edit.entry}>{challengeEntryOptions.map((option) => <option key={option}>{option}</option>)}</select></Field>
            <Field label="Skill level"><select className={input} name="level" defaultValue={edit.level}><option>Beginner</option><option>Intermediate</option></select></Field>
            <Field label="Featured equipment"><select className={input} name="product" defaultValue={edit.product}>{products.map(({ slug, name }) => <option key={slug} value={slug}>{name}</option>)}</select></Field>
            <Field label="Card color"><select className={input} name="tone" defaultValue={edit.tone}><option value="sky">Sky blue</option><option value="navy">Navy</option><option value="yellow">Yellow</option></select></Field>
          </div>
          <Field label="Card summary"><textarea className={textarea} name="summary" defaultValue={edit.summary} maxLength={280} required rows={2} /></Field>
          <Field label="Full brief"><textarea className={textarea} name="brief" defaultValue={edit.brief} maxLength={2500} required rows={4} /></Field>
          <Field label="What teams must submit" hint="Write one deliverable per line."><textarea className={textarea} name="deliverables" defaultValue={edit.deliverables.join("\n")} maxLength={2210} required rows={3} /></Field>
          <Field label="Scoring criteria" hint="Start each line with its percentage, such as 40 Working prototype. Weights must total 100%."><textarea className={textarea} name="criteria" defaultValue={edit.criteria.map(({ weight, label }) => `${weight} ${label}`).join("\n")} maxLength={1250} required rows={3} /></Field>
          <div className="flex flex-wrap justify-end gap-2">
            <Btn type="submit" tone="soft" value="draft" disabled={pending}>{edit.published ? "Unpublish and save draft" : "Save draft"}</Btn>
            <Btn type="submit" tone="primary" value="publish" disabled={pending}>{edit.published ? "Update published challenge" : "Publish challenge"}</Btn>
          </div>
        </form>}
      </Modal>
    </div>
  );
}
