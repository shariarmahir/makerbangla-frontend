"use client";

import Link from "next/link";
import { CalendarDays, Globe2, GraduationCap, Mail, MapPin, Search, Trophy } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { learningFeaturePath } from "@/lib/account/profile";
import {
  audiences,
  canShareCompetition,
  competitionPath,
  competitionStatus,
  competitionStatuses,
  entryTypes,
  scopes,
  type Competition,
} from "@/lib/challenges/catalog";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

const minute = 60_000;
const getCurrentMinute = () => Math.floor(Date.now() / minute) * minute;
const getInitialMinute = () => null;
const initialFilters = { query: "", scope: "", audience: "", entry: "", status: "", recognition: false };

function subscribeToMinute(onChange: () => void) {
  const timer = window.setInterval(onChange, minute);
  return () => window.clearInterval(timer);
}

function SelectFilter({ label, all, options, value, onChange }: {
  label: string;
  all: string;
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="grid min-w-0 gap-1.5 text-sm font-bold text-ink">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
        className="h-11 min-w-0 rounded-xl border border-line bg-white px-3 text-base font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <option value="">{all}</option>
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
    </label>
  );
}

function CompetitionCard({ competition, now }: { competition: Competition; now: number | null }) {
  const status = competitionStatus(competition, now);
  const ScopeIcon = competition.scope === "Bangladesh" ? MapPin : Globe2;
  return (
    <li className="flex h-full flex-col rounded-2xl border border-line bg-white p-5 shadow-[0_16px_38px_-28px_rgb(14_31_77/0.35)] sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <span className="inline-flex min-w-0 items-center gap-1.5 text-sm font-bold text-brand-strong">
          <ScopeIcon aria-hidden className="size-4 shrink-0" /> {competition.scope}
        </span>
        <span className={cn(
          "rounded-full px-2.5 py-1 text-sm font-bold",
          status === "Upcoming" || status === "Entry window" ? "bg-tile-sky/50 text-tile-navy" : "bg-soft text-ink-2",
        )}>{status}</span>
      </div>
      <h3 className="mt-3 text-xl leading-tight font-black tracking-tight text-ink">
        <Link href={competitionPath(competition.slug)} className="rounded-sm hover:text-brand-strong focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-brand">
          {competition.title}
        </Link>
      </h3>
      <p className="mt-1 text-sm font-semibold text-subtle">{competition.organizer}</p>
      <p className="my-4 leading-relaxed text-ink-2">{competition.summary}</p>
      <div className="mt-auto grid gap-2 text-sm text-ink-2">
        <p className="flex items-start gap-2"><CalendarDays aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-strong" /> {competition.timing}</p>
        <p className="flex items-start gap-2"><GraduationCap aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-strong" /> {competition.audiences.includes("Open to all") ? "Open to all" : competition.audiences.join(" · ")}</p>
        {competition.recognition && <p className="flex items-start gap-2"><Trophy aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-strong" /> {competition.recognition}</p>}
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <span className="text-sm font-bold text-ink">{competition.entry}</span>
        <Link href={competitionPath(competition.slug)} aria-label={`Event details for ${competition.title}`} className="inline-flex min-h-11 items-center gap-2 rounded-lg px-1 text-sm font-bold text-brand-strong hover:underline focus-visible:outline-2 focus-visible:outline-brand">
          Event details
        </Link>
      </div>
      {canShareCompetition(competition.slug) && <a href={`${learningFeaturePath(competitionPath(competition.slug), "share")}#share`} aria-label={`Share ${competition.title}`} className="mt-2 inline-flex min-h-11 items-center self-end px-1 text-sm font-bold text-brand-strong hover:underline">Share event</a>}
    </li>
  );
}

export function CompetitionDirectory({ items }: { items: readonly Competition[] }) {
  const [filters, setFilters] = useState(initialFilters);
  const now = useSyncExternalStore<number | null>(subscribeToMinute, getCurrentMinute, getInitialMinute);
  const query = filters.query.trim().toLowerCase();
  const matches = items.filter((competition) => (
    (!query || `${competition.title} ${competition.organizer} ${competition.category}`.toLowerCase().includes(query))
    && (!filters.scope || competition.scope === filters.scope)
    && (!filters.audience || competition.audiences.some((audience) => audience === filters.audience))
    && (!filters.entry || competition.entry === filters.entry)
    && (!filters.status || competitionStatus(competition, now) === filters.status)
    && (!filters.recognition || competition.recognition)
  ));
  const hasFilters = Boolean(filters.query || filters.scope || filters.audience || filters.entry || filters.status || filters.recognition);

  return (
    <section id="competitions" aria-labelledby="competitions-title" className="mt-8 scroll-mt-28 sm:mt-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <h2 id="competitions-title" className="text-[clamp(1.65rem,4vw,2.6rem)] leading-tight font-black tracking-[-0.045em] text-ink">Browse events</h2>
        </div>
      </div>

      <fieldset className="mt-4 rounded-2xl border border-line bg-soft p-4 sm:p-5">
        <legend className="px-1 text-sm font-bold text-ink">Filter events</legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.45fr_1fr_1fr_1fr_1fr]">
          <label className="grid min-w-0 gap-1.5 text-sm font-bold text-ink sm:col-span-2 lg:col-span-1">
            Search events
            <span className="relative min-w-0">
              <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
              <input type="search" maxLength={80} value={filters.query} onChange={(event) => setFilters({ ...filters, query: event.currentTarget.value })} placeholder="Event, organizer or topic" className="h-11 w-full rounded-xl border border-line bg-white pr-2 pl-9 text-base font-normal focus-visible:outline-2 focus-visible:outline-brand" />
            </span>
          </label>
          <SelectFilter label="Location" all="All locations" options={scopes} value={filters.scope} onChange={(scope) => setFilters({ ...filters, scope })} />
          <SelectFilter label="Level" all="All levels" options={audiences} value={filters.audience} onChange={(audience) => setFilters({ ...filters, audience })} />
          <SelectFilter label="Entry" all="All fees" options={entryTypes} value={filters.entry} onChange={(entry) => setFilters({ ...filters, entry })} />
          <SelectFilter label="Schedule" all="All editions" options={competitionStatuses} value={filters.status} onChange={(status) => setFilters({ ...filters, status })} />
        </div>
        <label className="mt-3 inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold text-ink">
          <input type="checkbox" checked={filters.recognition} onChange={(event) => setFilters({ ...filters, recognition: event.currentTarget.checked })}
            className="size-4 accent-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand" />
          Only events with awards or recognition
        </label>
      </fieldset>

      <div className="my-3 flex min-h-11 flex-wrap items-center justify-between gap-2">
        <p role="status" className="text-sm font-semibold text-subtle">{matches.length} {matches.length === 1 ? "event" : "events"}</p>
        {hasFilters && (
          <button type="button" onClick={() => setFilters(initialFilters)} className="min-h-11 rounded-md px-2 text-sm font-bold text-brand-strong hover:underline focus-visible:outline-2 focus-visible:outline-brand">Reset filters</button>
        )}
      </div>

      {matches.length ? (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {matches.map((competition) => <CompetitionCard competition={competition} key={competition.slug} now={now} />)}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-line bg-white p-6 text-center text-ink-2">No events match these filters.</p>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
        <p className="max-w-2xl text-sm leading-relaxed text-subtle">Confirm dates, fees and eligibility with the organizer before applying. For changes or new listings, email Makerbangla.</p>
        <a href={`mailto:${site.email}?subject=Makerbangla%20competition%20directory`} className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-bold text-brand-strong hover:underline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-brand">
          <Mail aria-hidden className="size-4" /> Email Makerbangla
        </a>
      </div>
    </section>
  );
}
