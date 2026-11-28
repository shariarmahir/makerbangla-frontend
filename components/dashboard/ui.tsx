import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Icon, type IconName } from "./icon";

/** Presentational building blocks for dashboard pages (server-safe). */

export function PageHeader({ title, description, children }: { title: string; description?: string; children?: React.ReactNode }) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-[clamp(1.5rem,2.4vw,2rem)] leading-tight font-bold tracking-tight text-ink">{title}</h1>
        {description && <p className="mt-1 text-sm text-subtle">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

export function Card({ title, icon, action, children, className, bodyClassName }: { title?: React.ReactNode; icon?: IconName; action?: React.ReactNode; children: React.ReactNode; className?: string; bodyClassName?: string }) {
  return (
    <section className={cn("flex min-w-0 flex-col rounded-xl border border-line bg-white p-4 sm:p-5", className)}>
      {(title || action) && (
        <header className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b border-line pb-3">
          {title && (
            <h2 className="flex min-w-0 items-center gap-2 text-base font-bold tracking-tight text-ink">
              {icon && <Icon name={icon} className="size-4 text-subtle" />}
              {title}
            </h2>
          )}
          {action}
        </header>
      )}
      <div className={cn("min-w-0 flex-1", bodyClassName)}>{children}</div>
    </section>
  );
}

const kpiTones = {
  blue: "text-brand-strong",
  yellow: "text-tile-navy",
  navy: "text-tile-navy",
  coral: "text-sale",
  sky: "text-brand-strong",
} as const;
export type KpiTone = keyof typeof kpiTones;

/** KPI tile: icon and label on one line, the figure and change below, then an optional trend strip (`spark`) or a small visual on the right (`children`). */
export function Kpi({ icon, label, value, delta, tone = "blue", foot, spark, children }: { icon: IconName; label: string; value: string; delta?: number; tone?: KpiTone; foot?: string; spark?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-white p-4 sm:p-5">
      <div className="flex items-start gap-2">
        <Icon name={icon} className={cn("mt-0.5 size-4", kpiTones[tone])} />
        <p className="min-w-0 flex-1 text-[13px] font-semibold text-subtle">{label}</p>
      </div>
      <div className="mt-3 flex min-w-0 items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="break-words text-[clamp(1.25rem,1.9vw,1.6rem)] leading-tight font-bold tracking-tight text-ink tabular-nums">{value}</span>
            {delta !== undefined && Number.isFinite(delta) && (
              <span className={cn("flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10.5px] font-black tabular-nums", delta >= 0 ? "bg-tile-sky/70 text-tile-navy" : "bg-tile-coral/12 text-sale")}>
                {delta >= 0 ? <ArrowUpRight aria-hidden className="size-3" /> : <ArrowDownRight aria-hidden className="size-3" />}
                <span className="sr-only">{delta >= 0 ? "Increase" : "Decrease"} of </span>{Math.abs(delta).toFixed(1)}%
              </span>
            )}
          </p>
          {foot && <p className="mt-1 text-xs text-subtle">{foot}</p>}
        </div>
        {children && <div className="shrink-0">{children}</div>}
      </div>
      {spark && <div className="-mx-1 mt-2 -mb-1">{spark}</div>}
    </div>
  );
}

const pillTones = {
  pending: "bg-tile-butter text-tile-navy",
  confirmed: "bg-tile-sky text-tile-navy",
  packed: "bg-brand/15 text-brand-strong",
  shipped: "bg-tile-sky text-tile-navy",
  delivered: "bg-soft text-tile-navy",
  cancelled: "bg-tile-coral/12 text-sale",
  neutral: "bg-soft text-subtle",
  warn: "bg-tile-coral text-white",
} as const;
export type PillTone = keyof typeof pillTones;

export function Pill({ tone = "neutral", children, className }: { tone?: PillTone; children: React.ReactNode; className?: string }) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs leading-none font-semibold whitespace-nowrap", pillTones[tone], className)}>{children}</span>;
}

export function Avatar({ name, photo, size = 36, className }: { name: string; photo?: string; size?: number; className?: string }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");
  return photo ? (
    // eslint-disable-next-line @next/next/no-img-element -- local uploads, already resized
    <img src={photo} alt="" width={size} height={size} className={cn("shrink-0 rounded-full object-cover ring-2 ring-white", className)} style={{ width: size, height: size }} />
  ) : (
    <span aria-hidden className={cn("grid shrink-0 place-items-center rounded-full bg-tile-sky/65 font-bold text-tile-navy ring-2 ring-white", className)} style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {initials || "?"}
    </span>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg bg-soft px-4 py-6 text-center text-sm text-subtle">{children}</p>;
}

/** Scrollable table wrapper with consistent header styling. */
export function Table({ head, children, className }: { head: React.ReactNode[]; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("-mx-4 overflow-x-auto px-4 sm:-mx-5 sm:px-5", className)}>
      <table className="w-full min-w-[640px] border-separate border-spacing-0 text-left text-[12.5px]">
        <thead>
          <tr className="text-xs font-semibold text-subtle">
            {head.map((h, i) => <th scope="col" key={i} className="border-b border-line px-3 pb-2.5 first:pl-0 last:pr-0">{h}</th>)}
          </tr>
        </thead>
        <tbody className="[&_td]:border-b [&_td]:border-line/70 [&_td]:px-3 [&_td]:py-3 [&_td:first-child]:pl-0 [&_td:last-child]:pr-0 [&_tr:last-child_td]:border-0">{children}</tbody>
      </table>
    </div>
  );
}
