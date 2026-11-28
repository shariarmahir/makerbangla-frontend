"use client";

import { useMemo, useState } from "react";
import { activityLabels, type PortfolioActivity } from "@/lib/account/portfolio";

const dayMs = 86_400_000;
const palette = ["bg-[#273450]", "bg-[#2768a6]", "bg-[#358dcb]", "bg-[#72c4ed]", "bg-[#ffdc65]"];
const dateLabel = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });
const monthLabel = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" });
const toDay = (date: Date) => date.toISOString().slice(0, 10);
const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function calendarFor(today: string, range: string) {
  const end = range === "recent" || today.startsWith(range) ? Date.parse(today) : Date.parse(`${range}-12-31`);
  const start = range === "recent" ? end - dayMs * 364 : Date.parse(`${range}-01-01`);
  const firstMonday = start - ((new Date(start).getUTCDay() + 6) % 7) * dayMs;
  const weeks = Math.ceil((end - firstMonday + dayMs) / (dayMs * 7));
  let month = -1;
  return Array.from({ length: weeks }, (_, i) => {
    const week = firstMonday + i * 7 * dayMs;
    const dates = Array.from({ length: 7 }, (_, j) => {
      const number = week + j * dayMs;
      return number < start || number > end ? null : new Date(number);
    });
    const first = dates.find((date) => date !== null);
    const newMonth = first?.getUTCMonth();
    const label = first && newMonth !== undefined && newMonth !== month ? monthLabel.format(first) : "";
    if (newMonth !== undefined) month = newMonth;
    return { dates, label, week };
  });
}

export function PortfolioCalendar({ history, today }: { history: PortfolioActivity[]; today: string }) {
  const [range, setRange] = useState("recent");
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const year = Number(today.slice(0, 4));
  const years = [...new Set([year, year - 1, ...history.map(({ day }) => Number(day.slice(0, 4)))])].sort((a, b) => b - a);
  const byDay = useMemo(() => {
    const result = new Map<string, PortfolioActivity[]>();
    for (const event of history) {
      const existing = result.get(event.day);
      if (existing) existing.push(event);
      else result.set(event.day, [event]);
    }
    return result;
  }, [history]);
  const weeks = calendarFor(today, range);
  const total = weeks.reduce((sum, { dates }) => sum + dates.reduce((count, date) => count + (date ? byDay.get(toDay(date))?.length ?? 0 : 0), 0), 0);
  const dayHistory = selectedDay ? byDay.get(selectedDay) : undefined;

  return (
    <div className="min-w-0 rounded-[26px] bg-[#101d39] p-5 text-white sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-bold">{total} {total === 1 ? "activity" : "activities"} {range === "recent" ? "in the last year" : `in ${range}`}</p>
        <label className="text-sm font-semibold text-blue-100">Period <select value={range} onChange={(event) => { setRange(event.currentTarget.value); setSelectedDay(null); }} className="ml-1 min-h-10 rounded-lg border border-white/25 bg-[#1e3054] px-2 text-white focus-visible:outline-2 focus-visible:outline-tile-yellow">
          <option value="recent">Last 12 months</option>
          {years.map((yearOption) => <option key={yearOption}>{yearOption}</option>)}
        </select></label>
      </div>
      <div className="mt-5 overflow-x-auto rounded-xl border border-white/15 p-3 focus-visible:outline-2 focus-visible:outline-tile-yellow" tabIndex={0} role="region" aria-label="Activity calendar. Scroll horizontally to see the full period.">
        <div className="grid min-w-[43rem] grid-cols-[2rem_minmax(0,1fr)] gap-2">
          <div aria-hidden className="grid pt-6 text-[9px] font-semibold text-blue-100">{weekdays.map((day, index) => <span key={day} className={index % 2 ? "invisible" : ""}>{day}</span>)}</div>
          <div className="grid gap-0.5 sm:gap-1" style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}>
            {weeks.map(({ week, label, dates }) => <div key={week} className="grid min-w-0 grid-rows-[1.25rem_repeat(7,minmax(0,1fr))] gap-0.5 sm:gap-1">
              <span aria-hidden className="relative h-5 text-[10px] font-semibold whitespace-nowrap text-blue-100">{label}</span>
              {dates.map((date, index) => {
                if (!date) return <span key={index} aria-hidden className="aspect-square" />;
                const day = toDay(date);
                const count = byDay.get(day)?.length ?? 0;
                const label = `${dateLabel.format(date)}, ${count} ${count === 1 ? "activity" : "activities"}`;
                const cellClass = `aspect-square w-full rounded-[2px] ${palette[Math.min(count, palette.length - 1)]}`;
                return count ? <button key={day} type="button" title={label} aria-label={label} aria-pressed={selectedDay === day} onClick={() => setSelectedDay(selectedDay === day ? null : day)} className={`${cellClass} focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-tile-yellow aria-pressed:ring-2 aria-pressed:ring-white`} /> : <span key={day} title={label} aria-hidden className={cellClass} />;
              })}
            </div>)}
          </div>
        </div>
      </div>
      <div className="mt-3 flex justify-end items-center gap-1.5 text-xs text-blue-100" aria-label="Calendar intensity from no activity to four or more activities">
        <span>Less</span>{palette.map((color) => <span key={color} aria-hidden className={`size-2.5 rounded-[2px] ${color}`} />)}<span>More</span>
      </div>
      {selectedDay && dayHistory && <div className="mt-4 border-t border-white/15 pt-4" role="status">
        <p className="text-sm font-bold">{dateLabel.format(new Date(`${selectedDay}T00:00:00Z`))}</p>
        <ul className="mt-2 space-y-1 text-sm text-blue-100">{dayHistory.map((item) => <li key={`${item.entryId}-${item.action}`}>{activityLabels[item.action]} · {item.title}</li>)}</ul>
      </div>}
    </div>
  );
}
