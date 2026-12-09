"use client";

import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import { addOrderNote, addPayment, advanceOrders, approveOrders, assignOrders, cancelOrder, clearCancelled, createQuote, deleteOrders, deleteQuote, recordOrderRefund, setQuoteStatus, updateOrderTracking } from "@/lib/admin/actions/orders";
import { mailto } from "@/lib/admin/pdf";
import { canDeleteOrder, couriers, moneyLeft, orderStatuses, statusLabel, type DashOrder, type OrderStatus, type Quote } from "@/lib/admin/types";
import { bdt, cn, dhakaDate } from "@/lib/utils";
import type { DeliveryOption } from "@/lib/site";
import { Icon, type IconName } from "./icon";
import { Btn, ConfirmButton, download, Field, input, Modal, textarea, toCsv, toast, useAction } from "./kit";
import { LinesEditor, type Line, type PickProduct } from "./lines-editor";
import { addressOf as addr, emailDocument, invoicePdf, OrderDocumentPreview, paidOf as paid, type DocumentRequest } from "./order-docs";
import { matchesOrder, OrderHistory, orderTimeline, ProductTracking, trackingDate } from "./order-tracking";
import { OrderForm, type KnownCustomer } from "./order-form";
import { TaskForm } from "./tasks-board";
import { Avatar, Card, Empty, Pill } from "./ui";

/**
 * Order management, first click to doorstep: website orders land in "New" for the owner to approve or reject;
 * approval assigns a team member, who packs, hands the parcel to a courier (with tracking) and confirms delivery.
 * Fulfillment and tracking are based on the order records.
 */

export type Member = { id: string; name: string; photo?: string };
type Exec = ReturnType<typeof useAction>["exec"];

const flow = ["pending", "confirmed", "packed", "shipped", "delivered"] as const;
const lane: Record<(typeof flow)[number], { dot: string; icon: IconName }> = {
  pending: { dot: "bg-tile-yellow", icon: "bell" },
  confirmed: { dot: "bg-tile-sky", icon: "circle-check" },
  packed: { dot: "bg-brand", icon: "box" },
  shipped: { dot: "bg-tile-navy", icon: "truck" },
  delivered: { dot: "bg-tile-midnight", icon: "check-check" },
};
const nextStep = (o: DashOrder): { label: string; icon: IconName; ship?: boolean } | null =>
  o.status === "confirmed" ? { label: "Pack", icon: "box" } : o.status === "packed" ? (o.delivery.id === "pickup" ? { label: "Handed over", icon: "check-check" } : { label: "Ship", icon: "truck", ship: true }) : o.status === "shipped" ? { label: "Delivered", icon: "check-check" } : null;

const PER_PAGE = 20;
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
const date = (iso: string, time = false) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", ...(time ? { hour: "2-digit", minute: "2-digit" } : { year: "2-digit" }), timeZone: "Asia/Dhaka" });

// Client clock for "waiting 3h" labels; the server snapshot is null so hydration matches.
const sub = (cb: () => void) => {
  const t = setInterval(cb, 60_000);
  return () => clearInterval(t);
};
const useNow = () => useSyncExternalStore(sub, () => Math.floor(Date.now() / 60_000) * 60_000, () => null);
const age = (iso: string, now: number | null) => {
  if (now === null) return "";
  const m = Math.max(0, Math.round((now - Date.parse(iso)) / 60_000));
  return m < 60 ? `${m}m` : m < 1440 ? `${Math.floor(m / 60)}h` : `${Math.floor(m / 1440)}d`;
};

export function OrdersManager({ orders, quotes, products, customers, deliveryOptions, team, isAdmin, canEmail, canRefund, canAssignTasks, me }: { orders: DashOrder[]; quotes: Quote[]; products: PickProduct[]; customers: KnownCustomer[]; deliveryOptions: DeliveryOption[]; team: Member[]; isAdmin: boolean; canEmail: boolean; canRefund: boolean; canAssignTasks: boolean; me: string }) {
  const params = useSearchParams();
  const start = params.get("tab");
  const [tab, setTab] = useState<"board" | "list" | "history" | "products" | "quotes">(start === "history" || start === "quotes" || start === "board" || start === "products" ? start : "list");
  const [q, setQ] = useState("");
  const [mine, setMine] = useState(false);
  const [open, setOpen] = useState<string | null>(params.get("order"));
  const [ship, setShip] = useState<string[] | null>(null);
  const [reject, setReject] = useState<DashOrder | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [creating, setCreating] = useState(params.get("new") === "1");
  const [task, setTask] = useState<DashOrder | null>(null);
  const [delivery, setDelivery] = useState<DashOrder | null>(null);
  const [preview, setPreview] = useState<DocumentRequest | null>(null);
  const { pending, exec } = useAction();

  const s = q.trim().toLowerCase();
  const visible = useMemo(() => orders.filter((o) => (!mine || o.assignee === me) && matchesOrder(o, s)), [orders, mine, me, s]);
  const detail = orders.find((o) => o.id === open);
  const who = (id?: string) => team.find((m) => m.id === id);

  const act: Actions = {
    open: setOpen,
    preview: setPreview,
    approve: (ids) => exec(() => approveOrders({ ids }), ids.length > 1 ? `${ids.length} orders approved` : "Order approved"),
    reject: setReject,
    advance: (o) => {
      if (nextStep(o)?.ship) return setShip([o.id]);
      if (o.status !== "confirmed") return setDelivery(o);
      void exec(() => advanceOrders({ ids: [o.id], expectedStatus: o.status }), "Order packed");
    },
    pending,
    isAdmin,
    who,
  };

  const exportCsv = () =>
    download(`orders-${dhakaDate()}.csv`, toCsv([["Order", "Date", "Customer", "Phone", "Delivery", "Items", "Total", "Paid", "Due", "Status", "Handled by", "Courier", "Tracking", "Source"], ...visible.map((o) => [o.id, dhakaDate(o.createdAt), o.customer.name, o.customer.phone, o.delivery.label, o.lines.map((l) => `${l.qty}x ${l.name}`).join("; "), o.total, paid(o), o.status === "cancelled" ? 0 : o.total - paid(o), statusLabel[o.status], who(o.assignee)?.name ?? "", o.courier?.name ?? "", o.courier?.tracking ?? "", o.source])]));

  const tabs = [["list", "Orders"], ["board", "Fulfilment"], ["history", "Order journal"], ["products", "Product tracking"], ["quotes", "Quotations"]] as const;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Orders views" className="flex flex-wrap gap-1 rounded-xl border border-line bg-white p-1">
          {tabs.map(([t, label]) => (
            <button type="button" key={t} aria-pressed={tab === t} onClick={() => setTab(t)} className={cn("min-h-10 rounded-lg px-3 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand", tab === t ? "bg-tile-navy text-white" : "text-subtle hover:bg-soft hover:text-ink")}>
              {label}
            </button>
          ))}
        </div>
        {(tab === "list" || tab === "board") && (
          <>
            <label className="relative ml-auto w-full sm:w-64">
              <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-brand" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order, customer, SKU or tracking" aria-label="Search orders" className={cn(input, "bg-white pl-9")} />
            </label>
            {!isAdmin && (
              <Btn tone={mine ? "primary" : "ghost"} aria-pressed={mine} onClick={() => setMine((m) => !m)}><Icon name="user-check" className="size-4" /> Mine</Btn>
            )}
            {tab === "board" && <Btn onClick={exportCsv}>Export order list</Btn>}
            <Btn tone="primary" onClick={() => setCreating(true)}>New order</Btn>
          </>
        )}
        {tab === "quotes" && <Btn tone="primary" className="ml-auto" onClick={() => setQuoting(true)}><Icon name="plus" className="size-4" /> New quotation</Btn>}
      </div>

      {tab === "board" ? (
        <Board orders={visible} act={act} />
      ) : tab === "list" ? (
        <OrderList key={`${params.get("status")}:${s}:${mine}`} orders={visible} act={act} exec={exec} team={team} onShip={setShip} initial={params.get("status")} />
      ) : tab === "history" ? (
        <OrderHistory orders={orders} onOpen={setOpen} />
      ) : tab === "products" ? (
        <ProductTracking orders={orders} products={products} onOpen={setOpen} />
      ) : (
        <Quotes quotes={quotes} exec={exec} isAdmin={isAdmin} canEmail={canEmail} pending={pending} onPreview={setPreview} />
      )}

      <Modal open={!!detail && !ship && !reject && !task && !delivery && !preview} onOpenChange={(o) => !o && setOpen(null)} title={detail ? `Order ${detail.id}` : ""} wide>
        {detail && <OrderDetail key={detail.id} o={detail} others={orders.filter((x) => x.customer.phone === detail.customer.phone && x.id !== detail.id)} act={act} exec={exec} team={team} products={products} canRefund={canRefund} onReject={() => setReject(detail)} onTask={canAssignTasks ? () => setTask(detail) : undefined} onDeleted={() => setOpen(null)} />}
      </Modal>
      <Modal open={!!ship} onOpenChange={(o) => !o && setShip(null)} title={ship && ship.length > 1 ? `Ship ${ship.length} orders` : "Hand over to courier"}>
        {ship && <ShipForm ids={ship} exec={exec} pending={pending} onDone={() => setShip(null)} />}
      </Modal>
      <Modal open={!!reject} onOpenChange={(o) => !o && setReject(null)} title={reject ? `${reject.status === "pending" ? "Reject" : reject.status === "delivered" ? "Record a return of" : "Cancel"} ${reject.id}` : ""}>
        {reject && <RejectForm o={reject} exec={exec} pending={pending} onDone={() => setReject(null)} />}
      </Modal>
      <Modal open={!!task && canAssignTasks} onOpenChange={(o) => !o && setTask(null)} title={task ? `Task for ${task.id}` : ""}>
        {task && canAssignTasks && <TaskForm task={{ title: `${task.id}: `, priority: "important", assignee: task.assignee && (isAdmin || task.assignee !== "admin") ? task.assignee : me, orderId: task.id }} people={team.filter((person) => isAdmin || person.id !== "admin")} isAdmin={isAdmin} me={me} onDone={() => setTask(null)} />}
      </Modal>
      <Modal open={!!delivery} onOpenChange={(o) => !o && setDelivery(null)} title={delivery?.delivery.id === "pickup" ? "Confirm pickup" : "Confirm delivery"}>
        {delivery && <DeliveryForm order={delivery} exec={exec} pending={pending} onDone={() => setDelivery(null)} />}
      </Modal>
      <OrderDocumentPreview document={preview} onClose={() => setPreview(null)} />
      <Modal open={quoting} onOpenChange={setQuoting} title="New quotation" wide>
        <NewQuote products={products} exec={exec} pending={pending} onDone={() => setQuoting(false)} />
      </Modal>
      <Modal open={creating} onOpenChange={setCreating} title="New order" wide>
        {creating && <OrderForm mode="order" products={products} customers={customers} deliveryOptions={deliveryOptions} onDone={() => setCreating(false)} />}
      </Modal>
    </div>
  );
}

type Actions = {
  open: (id: string) => void;
  preview: (document: DocumentRequest) => void;
  approve: (ids: string[]) => void;
  reject: (o: DashOrder) => void;
  advance: (o: DashOrder) => void;
  pending: boolean;
  isAdmin: boolean;
  who: (id?: string) => Member | undefined;
};

/** Live board: one row per stage, cards wrap across the row (no inner scrollbars). Delivered shows the last 7 days. */
function Board({ orders, act }: { orders: DashOrder[]; act: Actions }) {
  const now = useNow();
  const week = now === null ? 0 : now - 7 * 86_400_000;
  const [more, setMore] = useState<string[]>([]);
  const cap = 8;
  return (
    <div className="space-y-3">
      {flow.map((st) => {
        const all = orders.filter((o) => o.status === st && (st !== "delivered" || Date.parse(o.history.at(-1)?.at ?? o.createdAt) > week));
        const full = more.includes(st);
        return (
          <section key={st} aria-label={statusLabel[st]} className={cn("dash-rise rounded-[24px] p-3 ring-1 sm:p-4", st === "pending" ? "bg-tile-butter/45 ring-tile-yellow/70" : "bg-white/80 ring-line")}>
            <header className="flex flex-wrap items-center gap-2.5">
              <span className={cn("grid size-9 place-items-center rounded-xl", st === "pending" ? "bg-tile-yellow text-tile-navy" : st === "delivered" ? "bg-tile-navy text-tile-yellow" : "bg-tile-sky text-tile-navy")}><Icon name={lane[st].icon} className="size-4.5" /></span>
              <h3 className="text-[15px] font-black text-ink">{statusLabel[st]}{st === "delivered" && <span className="ml-1.5 text-[12px] font-bold text-subtle">· last 7 days</span>}</h3>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[12px] font-black text-tile-navy tabular-nums ring-1 ring-line">{all.length}</span>
              <span className="text-[12px] font-bold text-subtle tabular-nums">{bdt(all.reduce((n, o) => n + o.total, 0))}</span>
              <span className="ml-auto flex gap-2">
                {st === "pending" && act.isAdmin && all.length > 1 && <Btn size="sm" tone="primary" disabled={act.pending} onClick={() => act.approve(all.map((o) => o.id))}><Icon name="check-check" className="size-3.5" /> Approve all {all.length}</Btn>}
                {all.length > cap && <Btn size="sm" tone="ghost" onClick={() => setMore((m) => (full ? m.filter((x) => x !== st) : [...m, st]))}>{full ? "Show less" : `Show all ${all.length}`}</Btn>}
              </span>
            </header>
            {all.length === 0 ? (
              <p className="mt-3 text-[12.5px] font-semibold text-subtle">{st === "pending" ? "No new orders waiting." : "Nothing here right now."}</p>
            ) : (
              <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(232px,1fr))] gap-2.5">
                {(full ? all : all.slice(0, cap)).map((o) => <OrderCard key={o.id} o={o} act={act} now={now} />)}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

function OrderCard({ o, act, now }: { o: DashOrder; act: Actions; now: number | null }) {
  const p = paid(o), pct = o.total ? Math.min(100, (p / o.total) * 100) : 0;
  const step = nextStep(o);
  const waited = now !== null && o.status === "pending" && now - Date.parse(o.createdAt) > 86_400_000;
  const handler = act.who(o.assignee);
  return (
    <li data-anim className="dash-rise group rounded-2xl bg-white p-3 shadow-[0_10px_24px_-20px_rgb(14_31_77/0.7)] ring-1 ring-line transition-[box-shadow,translate] hover:-translate-y-0.5 hover:shadow-[0_18px_30px_-20px_rgb(14_31_77/0.7)]">
      <div className="flex items-center gap-2">
        <button onClick={() => act.open(o.id)} className="truncate text-[12.5px] font-black text-tile-navy hover:underline">{o.id}</button>
        <span className={cn("ml-auto shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-black tabular-nums", waited ? "bg-tile-coral text-white" : "bg-soft text-subtle")} title="Time since the order came in">
          {age(o.createdAt, now)}
        </span>
      </div>
      <p className="mt-1.5 truncate text-[13px] font-black text-ink">{o.customer.name}</p>
      <p className="truncate text-[11.5px] font-semibold text-subtle">{o.delivery.id === "pickup" ? "Store pickup" : o.delivery.city || o.delivery.label} · {plural(o.lines.reduce((n, l) => n + l.qty, 0), "item")}</p>
      <div className="mt-2 flex items-center gap-2">
        <b className="text-[13px] text-ink tabular-nums">{bdt(o.total)}</b>
        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-soft"><span className={cn("block h-full rounded-full", pct >= 100 ? "bg-tile-navy" : "bg-tile-yellow")} style={{ width: `${pct}%` }} /></span>
      </div>
      {o.courier && <p className="mt-2 flex items-center gap-1.5 truncate text-[11px] font-bold text-tile-navy"><Icon name="map-pin" className="size-3.5 text-brand" />{o.courier.name}{o.courier.tracking && ` · ${o.courier.tracking}`}</p>}
      <div className="mt-2.5 flex items-center gap-1.5 border-t border-line/70 pt-2.5">
        {handler ? <span title={`Handled by ${handler.name}`}><Avatar name={handler.name} photo={handler.photo} size={24} /></span> : <span title="Unassigned" className="grid size-6 place-items-center rounded-full border border-dashed border-line text-[10px] font-black text-subtle">?</span>}
        <span className="ml-auto flex gap-1">
          {o.status === "pending" ? (
            act.isAdmin ? (
              <>
                <Btn size="icon" tone="danger" aria-label={`Reject ${o.id}`} disabled={act.pending} onClick={() => act.reject(o)}><X className="size-4" /></Btn>
                <Btn size="sm" tone="primary" disabled={act.pending} onClick={() => act.approve([o.id])}><Icon name="check" className="size-3.5" /> Approve</Btn>
              </>
            ) : (
              <span className="flex items-center gap-1 text-[10.5px] font-black text-tile-navy"><Icon name="hourglass" className="size-3.5" /> Owner approval</span>
            )
          ) : step ? (
            <Btn size="sm" tone={step.label === "Pack" ? "accent" : "primary"} disabled={act.pending} onClick={() => act.advance(o)}><Icon name={step.icon} className="size-3.5" /> {step.label}</Btn>
          ) : (
            <Pill tone={p >= o.total ? "delivered" : "pending"}>{p >= o.total ? "Paid" : `Due ${bdt(o.total - p)}`}</Pill>
          )}
        </span>
      </div>
    </li>
  );
}

function OrderList({ orders, act, exec, team, onShip, initial }: { orders: DashOrder[]; act: Actions; exec: Exec; team: Member[]; onShip: (ids: string[]) => void; initial: string | null }) {
  const [status, setStatus] = useState<OrderStatus | "all">((orderStatuses as readonly string[]).includes(initial ?? "") ? (initial as OrderStatus) : "all");
  const [page, setPage] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const [period, setPeriod] = useState("all");
  const [pay, setPay] = useState("all");
  const [handler, setHandler] = useState("all");
  const [sort, setSort] = useState("new");
  const [late, setLate] = useState(false);
  const now = useNow();
  const counts = useMemo(() => Object.fromEntries(orderStatuses.map((s) => [s, orders.filter((o) => o.status === s).length])), [orders]);
  // "Stuck" orders: no step taken for over a day.
  const lateIds = new Set(now === null ? [] : orders.filter((o) => ["pending", "confirmed", "packed"].includes(o.status) && now - Date.parse(o.history.at(-1)?.at ?? o.createdAt) > 86_400_000).map((o) => o.id));
  const shown = orders
    .filter((o) => {
      const p = paid(o);
      return (
        (status === "all" || o.status === status) &&
        (period === "all" || now === null || now - Date.parse(o.createdAt) <= Number(period) * 86_400_000) &&
        (pay === "all" || (pay === "paid" ? p >= o.total : pay === "partial" ? p > 0 && p < o.total : p === 0 && o.status !== "cancelled")) &&
        (handler === "all" || (handler === "none" ? !o.assignee : o.assignee === handler)) &&
        (!late || lateIds.has(o.id))
      );
    })
    .sort((a, b) => (sort === "high" ? b.total - a.total : sort === "old" ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt)));
  const filters: [string, (v: string) => void, string, [string, string][]][] = [
    [period, setPeriod, "Period", [["all", "Any time"], ["1", "Past 24 hours"], ["7", "7 days"], ["30", "30 days"]]],
    [pay, setPay, "Payment", [["all", "Any payment"], ["unpaid", "Unpaid"], ["partial", "Part paid"], ["paid", "Paid"]]],
    [handler, setHandler, "Handled by", [["all", "Anyone"], ["none", "Unassigned"], ...team.map((m): [string, string] => [m.id, m.name])]],
    [sort, setSort, "Sort", [["new", "Newest first"], ["old", "Oldest first"], ["high", "Highest total"]]],
  ];

  const pages = Math.max(1, Math.ceil(shown.length / PER_PAGE));
  const pg = Math.min(page, pages - 1);
  const rows = shown.slice(pg * PER_PAGE, pg * PER_PAGE + PER_PAGE);
  const allPicked = rows.length > 0 && rows.every((o) => picked.includes(o.id));
  const sel = shown.filter((o) => picked.includes(o.id));
  const toPack = sel.filter((o) => o.status === "confirmed");
  const toShip = sel.filter((o) => nextStep(o)?.ship);
  const assignable = sel.filter((o) => o.status !== "cancelled" && o.status !== "delivered");
  const done = () => setPicked([]);
  const clearable = orders.filter((o) => o.status === "cancelled" && canDeleteOrder(o)).length;

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {(["all", ...orderStatuses] as const).map((s) => (
          <button key={s} aria-pressed={status === s} onClick={() => { setStatus(s); setPage(0); done(); }} className={cn("min-h-9 rounded-lg px-3 text-xs font-bold", status === s ? "bg-tile-navy text-white" : "bg-soft text-subtle hover:text-ink")}>
            {s === "all" ? "All" : statusLabel[s]} <span className="tabular-nums opacity-70">{s === "all" ? orders.length : counts[s]}</span>
          </button>
        ))}
        {act.isAdmin && clearable > 0 && <ConfirmButton label={`Clear cancelled · ${clearable}`} confirm={`Remove ${plural(clearable, "order")}`} onConfirm={() => exec(() => clearCancelled(), "Cancelled orders cleared")} className="ml-auto" />}
        <Btn size="sm" className={cn(!(act.isAdmin && clearable > 0) && "ml-auto")} disabled={!shown.length} onClick={() => download("orders.csv", toCsv([
          ["Order", "Date", "Customer", "Items", "Total", "Paid", "Status", "Tracking"],
          ...shown.map((order) => [order.id, order.createdAt, order.customer.name, order.lines.map((line) => `${line.qty} × ${line.name}${line.sku ? ` (${line.sku})` : ""}`).join(", "), order.total, paid(order), statusLabel[order.status], order.courier?.tracking]),
        ]))}>Export results</Btn>
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl bg-soft p-2">
        {filters.map(([v, set, label, opts]) => (
          <select key={label} value={v} aria-label={label} onChange={(e) => (set(e.target.value), setPage(0))} className="h-9 rounded-xl bg-white px-2.5 text-[12.5px] font-bold text-ink ring-1 ring-line outline-none focus:ring-2 focus:ring-brand">
            {opts.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        ))}
        <button onClick={() => (setLate((l) => !l), setPage(0))} aria-pressed={late} className={cn("flex h-9 items-center gap-1.5 rounded-xl px-3 text-[12.5px] font-black ring-1", late ? "bg-tile-coral text-white ring-tile-coral" : "bg-white text-sale ring-line")}>
          <Icon name="alarm-clock" className="size-4" /> Stuck over 24 h · {lateIds.size}
        </button>
        <span className="ml-auto px-2 text-[12px] font-bold text-subtle tabular-nums">{shown.length} orders · {bdt(shown.reduce((n, o) => n + o.total, 0))}</span>
      </div>


      {sel.length > 0 && (
        <div className="dash-rise mb-3 flex flex-wrap items-center gap-2 rounded-2xl bg-tile-navy px-3 py-2 text-[12.5px] font-bold text-white">
          <span className="px-1">{sel.length} selected</span>
          {act.isAdmin && sel.some((o) => o.status === "pending") && <Btn size="sm" tone="accent" disabled={act.pending} onClick={() => exec(() => approveOrders({ ids: sel.filter((o) => o.status === "pending").map((o) => o.id) }), "Approved").then((r) => r.ok && done())}><Icon name="check-check" className="size-3.5" /> Approve</Btn>}
          {toPack.length > 0 && <Btn size="sm" tone="soft" disabled={act.pending} onClick={() => exec(() => advanceOrders({ ids: toPack.map((o) => o.id), expectedStatus: "confirmed" }), "Orders packed").then((r) => r.ok && done())}>Pack · {toPack.length}</Btn>}
          {toShip.length > 0 && <Btn size="sm" tone="soft" onClick={() => (onShip(toShip.map((o) => o.id)), done())}><Icon name="truck" className="size-3.5" /> Ship · {toShip.length}</Btn>}
          {act.isAdmin && assignable.length > 0 && (
            <select aria-label="Assign selected open orders to" defaultValue="" onChange={(e) => e.target.value && exec(() => assignOrders({ ids: assignable.map((o) => o.id), assignee: e.target.value }), "Assigned").then((r) => r.ok && done())} className="h-8 rounded-xl bg-white/10 px-2 text-[12px] font-bold text-white ring-1 ring-white/20 outline-none [&>option]:text-ink">
              <option value="">Assign to…</option>
              {team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          )}
          {act.isAdmin && sel.every(canDeleteOrder) && <ConfirmButton label="Delete" confirm={`Delete ${sel.length}`} onConfirm={() => exec(() => deleteOrders({ ids: sel.map((o) => o.id) }), "Orders deleted").then((r) => r.ok && done())} className="ml-auto" />}
          <Btn size="sm" tone="ghost" className={cn(!act.isAdmin && "ml-auto")} onClick={done}>Clear</Btn>
        </div>
      )}

      {shown.length === 0 ? (
        <Empty>No orders match.</Empty>
      ) : (
        <>
        <ul className="space-y-2 xl:hidden">
          {rows.map((o) => (
            <li key={o.id} className="rounded-xl border border-line p-3">
              <div className="flex items-start gap-2.5">
                <input type="checkbox" aria-label={`Select ${o.id}`} checked={picked.includes(o.id)} onChange={() => setPicked((list) => list.includes(o.id) ? list.filter((id) => id !== o.id) : [...list, o.id])} className="mt-1 size-4 shrink-0 accent-[var(--color-tile-navy)]" />
                <div className="min-w-0 flex-1">
                  <button type="button" onClick={() => act.open(o.id)} className="text-left text-sm font-bold text-tile-navy hover:underline">{o.id}</button>
                  <p className="break-words text-xs text-subtle">{o.customer.name} · {date(o.createdAt, true)}</p>
                </div>
                <Pill tone={o.status}>{statusLabel[o.status]}</Pill>
              </div>
              <p className="mt-2 break-words text-xs text-subtle">{plural(o.lines.reduce((sum, line) => sum + line.qty, 0), "item")} · {bdt(o.total)}{o.courier?.tracking ? ` · ${o.courier.tracking}` : ""}</p>
              <div className="mt-2"><OrderRowActions order={o} actions={act} /></div>
            </li>
          ))}
        </ul>
        <div className="-mx-5 hidden overflow-x-auto px-5 xl:block">
          <table className="w-full min-w-[920px] text-left text-[12.5px]">
            <thead>
              <tr className="border-b border-line text-[11px] font-black tracking-wide text-subtle uppercase [&>th]:px-2 [&>th]:pb-2.5">
                <th className="w-8 !pl-0"><input type="checkbox" aria-label="Select all" checked={allPicked} onChange={() => setPicked(allPicked ? [] : rows.map((o) => o.id))} className="size-4 accent-[var(--color-tile-navy)]" /></th>
                <th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th><th>Handled by</th><th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => {
                const p = paid(o), pct = o.total ? Math.min(100, (p / o.total) * 100) : 0;
                const h = act.who(o.assignee);
                return (
                  <tr key={o.id} className="border-b border-line/70 last:border-0 hover:bg-soft/50 [&>td]:px-2 [&>td]:py-3">
                    <td className="!pl-0"><input type="checkbox" aria-label={`Select ${o.id}`} checked={picked.includes(o.id)} onChange={() => setPicked((s) => (s.includes(o.id) ? s.filter((x) => x !== o.id) : [...s, o.id]))} className="size-4 accent-[var(--color-tile-navy)]" /></td>
                    <td><button onClick={() => act.open(o.id)} className="text-left font-black text-tile-navy hover:underline">{o.id}</button><span className="block text-[11px] font-semibold text-subtle">{date(o.createdAt, true)}</span></td>
                    <td><span className="flex items-center gap-2"><Avatar name={o.customer.name} size={28} /><span><b className="block text-ink">{o.customer.name}</b><span className="text-[11px] text-subtle">{o.customer.phone}</span></span></span></td>
                    <td className="max-w-44 truncate text-subtle" title={o.lines.map((l) => `${l.qty}× ${l.name}`).join(", ")}>{o.lines.reduce((n, l) => n + l.qty, 0)} · {o.lines[0]?.name}</td>
                    <td className="font-black text-ink tabular-nums">{bdt(o.total)}</td>
                    <td className="min-w-28">
                      <span className="text-[11.5px] font-bold tabular-nums">{bdt(p)}</span>
                      <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-soft"><span className={cn("block h-full rounded-full", pct >= 100 ? "bg-tile-navy" : "bg-tile-yellow")} style={{ width: `${pct}%` }} /></span>
                    </td>
                    <td><Pill tone={o.status}>{statusLabel[o.status]}</Pill></td>
                    <td>{h ? <span className="flex items-center gap-1.5 font-bold text-ink"><Avatar name={h.name} photo={h.photo} size={24} /><span className="max-w-24 truncate">{h.name.split(" ")[0]}</span></span> : <span className="text-subtle">—</span>}</td>
                    <td className="text-right">
                      <OrderRowActions order={o} actions={act} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        </>
      )}
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-4 flex items-center gap-1.5 text-[12.5px] font-bold text-subtle">
          <Btn size="sm" tone="soft" disabled={pg === 0} onClick={() => setPage(pg - 1)}><Icon name="chevron-left" className="size-3.5" /> Previous</Btn>
          <span className="px-2 tabular-nums">Page {pg + 1} of {pages} · {shown.length} orders</span>
          <Btn size="sm" tone="soft" disabled={pg >= pages - 1} onClick={() => setPage(pg + 1)}>Next <Icon name="chevron-right" className="size-3.5" /></Btn>
        </nav>
      )}
    </Card>
  );
}

function OrderRowActions({ order, actions }: { order: DashOrder; actions: Actions }) {
  const step = nextStep(order);
  return (
    <span className="inline-flex flex-wrap gap-1">
      <Btn size="sm" tone="soft" onClick={() => actions.open(order.id)} aria-label={`View order ${order.id}`}>View</Btn>
      {order.status !== "pending" && <Btn size="sm" onClick={() => invoicePdf(order)} aria-label={`Download invoice for ${order.id}`}>PDF</Btn>}
      {order.status === "pending" && actions.isAdmin && <Btn size="sm" tone="primary" disabled={actions.pending} onClick={() => actions.approve([order.id])}>Approve</Btn>}
      {step && <Btn size="sm" tone="primary" disabled={actions.pending} onClick={() => actions.advance(order)}>{step.label}</Btn>}
    </span>
  );
}

function ShipForm({ ids, exec, pending, onDone }: { ids: string[]; exec: Exec; pending: boolean; onDone: () => void }) {
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const r = await exec(() => advanceOrders({ ids, expectedStatus: "packed", courier: String(f.get("courier")), tracking: String(f.get("tracking") ?? "").trim() || undefined }), ids.length > 1 ? `${ids.length} orders on the way` : "Parcel on the way");
        if (r.ok) onDone();
      }}
    >
      <Field label="Courier">
        <select name="courier" className={input} defaultValue="Pathao">{couriers.map((c) => <option key={c}>{c}</option>)}</select>
      </Field>
      {ids.length === 1
        ? <Field label="Consignment number" hint="Shown on the customer’s tracking page."><input name="tracking" maxLength={40} className={input} placeholder="e.g. PTH-48210593" /></Field>
        : <p className="text-sm text-subtle">After dispatch, open each order to enter its individual consignment number.</p>}
      <div className="flex justify-end gap-2">
        <Btn onClick={onDone}>Cancel</Btn>
        <Btn type="submit" tone="primary" disabled={pending}><Icon name="truck" className="size-4" /> Mark on the way</Btn>
      </div>
    </form>
  );
}

function DeliveryForm({ order, exec, pending, onDone }: { order: DashOrder; exec: Exec; pending: boolean; onDone: () => void }) {
  const due = Math.max(0, order.total - paid(order));
  return (
    <form className="space-y-4" onSubmit={async (event) => {
      event.preventDefault();
      const confirmPayment = new FormData(event.currentTarget).get("paid") === "on";
      if ((await exec(() => advanceOrders({ ids: [order.id], expectedStatus: order.status, confirmPayment }), "Delivery recorded")).ok) onDone();
    }}>
      <p className="text-sm text-ink">{order.id} · {order.customer.name}</p>
      {due > 0 && <label className="flex items-start gap-2 rounded-xl border border-line bg-soft p-3 text-sm text-ink">
        <input type="checkbox" name="paid" className="mt-1 size-4 shrink-0 accent-[var(--color-tile-navy)]" />
        <span><strong>Confirm ${bdt(due)} cash received</strong><span className="mt-1 block text-xs text-subtle">Leave unchecked to keep the balance outstanding.</span></span>
      </label>}
      <div className="flex justify-end gap-2"><Btn onClick={onDone}>Back</Btn><Btn type="submit" tone="primary" disabled={pending}>Confirm handover</Btn></div>
    </form>
  );
}

const reasons = ["Customer unreachable", "Out of stock", "Duplicate order", "Fake or test order", "Customer asked to cancel"];

function RejectForm({ o, exec, pending, onDone }: { o: DashOrder; exec: Exec; pending: boolean; onDone: () => void }) {
  const [reason, setReason] = useState("");
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const returned = new FormData(e.currentTarget).has("returned");
        const r = await exec(() => cancelOrder({ id: o.id, reason, returned }), o.status === "pending" ? "Order rejected" : o.status === "delivered" ? "Return recorded" : "Order cancelled");
        if (r.ok) onDone();
      }}
    >
      <div className="flex flex-wrap gap-1.5">
        {reasons.map((r) => (
          <button key={r} type="button" onClick={() => setReason(r)} className={cn("h-8 rounded-full px-3 text-[12px] font-bold", reason === r ? "bg-tile-navy text-tile-yellow" : "bg-soft text-ink hover:bg-tile-sky/60")}>{r}</button>
        ))}
      </div>
      <Field label="Reason"><textarea value={reason} onChange={(e) => setReason(e.target.value)} required minLength={2} maxLength={200} className={textarea} /></Field>
      {(o.status === "shipped" || o.status === "delivered") && <label className="flex items-start gap-2 text-sm font-semibold text-ink">
        <input type="checkbox" name="returned" required className="mt-1 size-4 shrink-0 accent-[var(--color-tile-navy)]" />
        {o.status === "shipped" ? "The courier returned the parcel and its items are back in stock." : "The customer returned the items. They go back into stock."}
      </label>}
      <div className="flex justify-end gap-2">
        <Btn onClick={onDone}>Keep order</Btn>
        <Btn type="submit" tone="danger" disabled={pending || reason.trim().length < 2}><Icon name="ban" className="size-4" /> {o.status === "pending" ? "Reject order" : o.status === "delivered" ? "Record return" : "Cancel order"}</Btn>
      </div>
    </form>
  );
}

function RefundForm({ order, maximum, pending, exec }: { order: DashOrder; maximum: number; pending: boolean; exec: Exec }) {
  const retry = useRef<{ key: string; payload: string } | null>(null);
  return (
    <details className="mt-3 rounded-xl border border-line bg-white px-3 py-2">
      <summary className="cursor-pointer py-1 text-sm font-bold text-brand-strong">Record a refund</summary>
      <form className="grid gap-3 pt-3" onSubmit={async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        const refund = {
          amount: Number(data.get("amount")),
          method: String(data.get("method") ?? "").trim(),
          reference: String(data.get("reference") ?? "").trim(),
          reason: String(data.get("reason") ?? "").trim(),
        };
        const payload = JSON.stringify(refund);
        const attempt = retry.current?.payload === payload ? retry.current : { key: crypto.randomUUID(), payload };
        retry.current = attempt;
        const id = attempt.key;
        const result = await exec(() => recordOrderRefund(order.id, { ...refund, id }), "Refund recorded");
        if (result.ok) {
          retry.current = null;
          form.reset();
        }
      }}>
        <p className="text-sm text-subtle">Use this after sending the refund to the customer. Up to {bdt(maximum)} is available.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Refund amount"><input name="amount" type="number" min={1} max={maximum} step={1} required className={input} /></Field>
          <Field label="Payment method"><input name="method" placeholder="e.g. Cash or bKash" maxLength={40} required className={input} /></Field>
        </div>
        <Field label="Transaction or voucher reference"><input name="reference" minLength={2} maxLength={80} required className={input} /></Field>
        <Field label="Reason"><textarea name="reason" minLength={2} maxLength={200} required className={textarea} /></Field>
        <Btn type="submit" tone="primary" disabled={pending}>Record refund</Btn>
      </form>
    </details>
  );
}

function OrderDetail({ o, others, act, exec, team, products, canRefund, onReject, onTask, onDeleted }: { o: DashOrder; others: DashOrder[]; act: Actions; exec: Exec; team: Member[]; products: PickProduct[]; canRefund: boolean; onReject: () => void; onTask?: () => void; onDeleted: () => void }) {
  const p = paid(o), due = o.status === "cancelled" ? 0 : Math.max(0, o.total - p);
  const refunded = (o.refunds ?? []).reduce((total, refund) => total + refund.amount, 0);
  const owed = moneyLeft(o);
  const step = nextStep(o);
  const at = (s: OrderStatus) => o.history.findLast((h) => h.status === s);
  const stages = o.delivery.id === "pickup" ? flow.filter((status) => status !== "shipped") : flow;
  const reachedIdx = stages.findIndex((status) => status === o.status);
  const events = orderTimeline(o);
  const canTrack = o.delivery.id !== "pickup" && (o.status === "shipped" || o.status === "delivered");
  const wa = `https://wa.me/88${o.customer.phone.replace(/\D/g, "").replace(/^88/, "")}`;
  return (
    <div className="space-y-5">
      <ol aria-label="Fulfilment progress" className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {stages.map((s, i) => {
          const h = at(s);
          const on = i <= reachedIdx || !!h;
          const label = o.delivery.id === "pickup" && s === "packed" ? "Ready for pickup" : o.delivery.id === "pickup" && s === "delivered" ? "Collected" : statusLabel[s];
          return (
            <li key={s} aria-current={o.status === s ? "step" : undefined} className={cn("min-w-0 rounded-xl border px-3 py-2.5 sm:flex-1", o.status === s ? "border-tile-navy bg-tile-navy text-white" : on ? "border-line bg-soft text-ink" : "border-line text-subtle")}>
              <span className="block text-xs font-bold">{label}</span>
              {h && <span className="mt-1 block text-[11px]">{date(h.at, true)}</span>}
            </li>
          );
        })}
      </ol>
      {o.status === "cancelled" && <p className="rounded-xl bg-tile-coral/10 px-3 py-2 text-[12.5px] font-bold text-sale">Cancelled{o.cancelReason && ` — ${o.cancelReason}`}</p>}

      {/* Next action */}
      {act.isAdmin && o.status === "delivered" && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-soft p-3">
          <span className="px-1 text-[12.5px] font-bold text-subtle">Delivered. If the customer sends it back, or this was a test order, record a return.</span>
          {!owed && <Btn size="sm" tone="danger" className="ml-auto" onClick={onReject}>Record return</Btn>}
        </div>
      )}
      {act.isAdmin && owed > 0 && o.status !== "cancelled" && (
        <p className="rounded-xl bg-tile-butter/60 px-3 py-2 text-[12.5px] font-bold text-tile-navy">
          {canRefund ? `To ${o.status === "delivered" ? "record a return" : "cancel"}, first refund the ${bdt(owed)} paid with “Record a refund” below.` : `This order has ${bdt(owed)} paid, so it can't be cancelled until that payment is refunded.`}
        </p>
      )}
      {o.status !== "cancelled" && o.status !== "delivered" && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-tile-navy p-3 text-white">
          <span className="px-1 text-[12.5px] font-bold text-white/80">{o.status === "pending" ? (act.isAdmin ? "New order — approve to start packing." : "Waiting for the owner's approval.") : `Next: ${step?.label}`}</span>
          <span className="ml-auto flex gap-2">
            {act.isAdmin && !owed && <Btn size="sm" tone="danger" className="bg-white/10 text-white hover:bg-tile-coral" onClick={onReject}>{o.status === "pending" ? "Reject" : o.status === "shipped" ? "Record return" : "Cancel"}</Btn>}
            {o.status === "pending" ? act.isAdmin && <Btn size="sm" tone="accent" disabled={act.pending} onClick={() => act.approve([o.id])}>Approve</Btn> : step && <Btn size="sm" tone="accent" disabled={act.pending} onClick={() => act.advance(o)}>{step.label}</Btn>}
          </span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl bg-soft p-4 text-[12.5px]">
          <p className="mb-1 text-[11px] font-black tracking-wide text-subtle uppercase">Customer</p>
          <p className="font-black text-ink">{o.customer.name}</p>
          <p className="text-subtle">{o.customer.phone}{o.customer.email && ` · ${o.customer.email}`}</p>
          <p className="mt-2 text-subtle">{o.delivery.label}{addr(o) && ` — ${addr(o)}`}</p>
          {o.note && <p className="mt-2 text-ink-2"><b>Customer note:</b> {o.note}</p>}
          <div className="mt-3 flex gap-1.5">
            <a href={`tel:${o.customer.phone}`} className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-white px-2.5 text-[12px] font-bold text-tile-navy ring-1 ring-line hover:bg-tile-sky/50"><Icon name="phone" className="size-3.5 text-brand" /> Call</a>
            <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-white px-2.5 text-[12px] font-bold text-tile-navy ring-1 ring-line hover:bg-tile-sky/50"><Icon name="message-circle" className="size-3.5 text-brand" /> WhatsApp</a>
          </div>
        </div>
        <div className="space-y-2 rounded-2xl bg-soft p-4 text-[12.5px]">
          <p className="text-[11px] font-black tracking-wide text-subtle uppercase">Handling</p>
          {act.isAdmin && o.status !== "cancelled" && o.status !== "delivered" ? (
            <select aria-label="Handled by" value={o.assignee ?? ""} onChange={(e) => e.target.value && exec(() => assignOrders({ ids: [o.id], assignee: e.target.value }), "Assigned")} className={cn(input, "bg-white")}>
              <option value="">Unassigned</option>
              {team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          ) : (
            <p className="font-bold text-ink">{act.who(o.assignee)?.name ?? "Unassigned"}</p>
          )}
          <p className="text-subtle">Source: <b className="text-ink capitalize">{o.source}</b> · Payment: <b className="text-ink">{o.payment}</b></p>
          {o.courier && <div className="flex flex-wrap items-center gap-2 font-bold text-tile-navy">
            <span className="break-all">{o.courier.name}{o.courier.tracking && ` · ${o.courier.tracking}`}</span>
            {o.courier.tracking && <Btn size="sm" tone="soft" onClick={async () => {
              try {
                await navigator.clipboard.writeText(o.courier?.tracking ?? "");
                toast("Consignment number copied");
              } catch {
                toast("Copy the number from the tracking field.", false);
              }
            }}>Copy number</Btn>}
          </div>}
          {canTrack && <details className="rounded-xl border border-line bg-white p-2.5">
            <summary className="cursor-pointer font-bold text-tile-navy">Edit courier tracking</summary>
            <form key={`${o.courier?.name}:${o.courier?.tracking}`} className="mt-3 space-y-2" onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              void exec(() => updateOrderTracking({ id: o.id, courier: String(data.get("courier")), tracking: String(data.get("tracking")).trim() }), "Tracking updated");
            }}>
              <Field label="Courier"><select name="courier" className={input} defaultValue={o.courier?.name ?? couriers[0]}>{couriers.map((courier) => <option key={courier}>{courier}</option>)}</select></Field>
              <Field label="Consignment number"><input name="tracking" className={input} maxLength={40} defaultValue={o.courier?.tracking} /></Field>
              <Btn type="submit" size="sm" tone="primary" disabled={act.pending}>Save tracking</Btn>
            </form>
          </details>}
        </div>
      </div>

      <ul className="divide-y divide-line rounded-2xl ring-1 ring-line">
        {o.lines.map((l, index) => {
          const product = products.find((item) => item.slug === l.slug);
          return <li key={`${l.slug}:${index}`} className="flex flex-wrap items-center gap-3 px-4 py-2.5 text-[12.5px]">
            <span className="min-w-[7rem] flex-1 break-words font-bold text-ink">{l.name}<span className="block text-xs font-normal text-subtle">{[l.sku, product && `${product.stock} in catalogue`].filter(Boolean).join(" · ")}</span></span>
            <span className="text-subtle tabular-nums">{l.qty} × {bdt(l.price)}</span>
            <span className="w-24 text-right font-black tabular-nums">{bdt(l.qty * l.price)}</span>
          </li>;
        })}
        {!!o.discount && <li className="flex justify-between px-4 py-2.5 text-[12.5px] text-subtle"><span>Discount</span><span className="tabular-nums">− {bdt(o.discount)}</span></li>}
        <li className="flex justify-between px-4 py-2.5 text-[12.5px] text-subtle"><span>Delivery</span><span className="tabular-nums">{bdt(o.delivery.fee)}</span></li>
        <li className="flex justify-between px-4 py-3 text-[14px] font-black text-ink"><span>Total</span><span className="tabular-nums">{bdt(o.total)}</span></li>
      </ul>

      <div className="rounded-2xl bg-tile-sky/40 p-4">
        <p className="text-[12.5px] font-bold text-tile-navy">Paid <b className="tabular-nums">{bdt(p)}</b> · Due <b className="tabular-nums">{bdt(due)}</b>{refunded > 0 && <> · Refunded <b className="tabular-nums">{bdt(refunded)}</b></>}</p>
        {o.payments.length > 0 && (
          <ul className="mt-3 space-y-1.5">
            {o.payments.map((x, i) => (
              <li key={i} className="flex items-center gap-3 rounded-xl bg-white px-3 py-2 text-[12px]">
                <Icon name="receipt-text" className="size-4 text-brand" />
                <span className="flex-1 font-bold text-ink">{bdt(x.amount)} <span className="font-semibold text-subtle">· {x.method} · {date(x.at, true)}</span></span>
                <Btn size="sm" tone="soft" onClick={() => act.preview({ kind: "receipt", order: o, payment: i })}>View receipt</Btn>
              </li>
            ))}
          </ul>
        )}
        {o.refunds?.length ? <ul aria-label="Recorded refunds" className="mt-3 space-y-2">
          {o.refunds.map((refund) => <li key={refund.id} className="rounded-xl bg-white px-3 py-2 text-xs text-ink">
            <strong>Refunded {bdt(refund.amount)}</strong> · {refund.method} · {date(refund.at, true)}
            <span className="mt-1 block text-subtle">{refund.reference} · {refund.reason} · {refund.by}</span>
          </li>)}
        </ul> : null}
        {canRefund && !o.sample && p > refunded && <RefundForm order={o} maximum={p - refunded} pending={act.pending} exec={exec} />}
        {due > 0 && o.status !== "pending" && (
          <form
            className="mt-3 flex flex-wrap gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              exec(() => addPayment({ id: o.id, amount: Number(f.get("amount")), method: String(f.get("method")) }), "Payment recorded");
            }}
          >
            <input name="amount" type="number" min={1} max={due} defaultValue={due} required aria-label="Amount" className={cn(input, "w-36 bg-white")} />
            <select name="method" aria-label="Method" className={cn(input, "w-40 bg-white")}>
              {["Cash", "bKash", "Nagad", "Rocket", "Bank transfer", "Card"].map((m) => <option key={m}>{m}</option>)}
            </select>
            <Btn type="submit" tone="primary" disabled={act.pending}><Icon name="circle-dollar-sign" className="size-4" /> Record payment</Btn>
          </form>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {o.status !== "pending" && <Btn onClick={() => act.preview({ kind: "invoice", order: o })}>View invoice</Btn>}
        {o.payments.length > 0 && <Btn onClick={() => act.preview({ kind: "receipt", order: o })}>View payment receipt</Btn>}
        {o.status !== "pending" && o.status !== "cancelled" && o.delivery.id !== "pickup" && <Btn onClick={() => act.preview({ kind: "challan", order: o })}>View delivery challan</Btn>}
        {o.customer.email && (
          <a href={mailto(o.customer.email, `Your MakerBangla order ${o.id}`, `Hi ${o.customer.name},\n\nThank you for your order ${o.id}.\nTotal: ${bdt(o.total)} · Paid: ${bdt(p)} · Due: ${bdt(due)}\nStatus: ${statusLabel[o.status]}${o.courier ? `\nCourier: ${o.courier.name}${o.courier.tracking ? ` (${o.courier.tracking})` : ""}` : ""}\n\nTrack it any time at makerbangla.com/track\n\n— MakerBangla`)} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-white px-4 text-[13px] font-bold text-tile-navy ring-1 ring-line hover:bg-soft">
            <Icon name="mail-check" className="size-4 text-brand" /> Email customer
          </a>
        )}
        {onTask && <Btn onClick={onTask}>Assign task</Btn>}
        {act.isAdmin && canDeleteOrder(o) && <ConfirmButton label="Delete" onConfirm={() => exec(() => deleteOrders({ ids: [o.id] }), "Order deleted").then((r) => r.ok && onDeleted())} className="ml-auto h-10" />}
      </div>

      {/* Internal notes + timeline */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl p-4 ring-1 ring-line">
          <p className="mb-2 text-[11px] font-black tracking-wide text-subtle uppercase">Team notes</p>
          <ul className="max-h-40 space-y-2 overflow-y-auto text-[12.5px]">
            {!o.notes?.length && <li className="text-subtle">No notes yet. Only the team sees these.</li>}
            {o.notes?.map((n, i) => <li key={i} className="rounded-xl bg-soft px-3 py-2"><span className="text-ink">{n.text}</span><span className="block text-[11px] text-subtle">{n.by} · {date(n.at, true)}</span></li>)}
          </ul>
          <form
            className="mt-2 flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const text = String(new FormData(form).get("text") ?? "").trim();
              if (text && (await exec(() => addOrderNote({ id: o.id, text }))).ok) form.reset();
            }}
          >
            <input name="text" maxLength={300} placeholder="Add a note for the team" aria-label="Note" className={input} />
            <Btn type="submit" tone="primary" size="icon" className="size-10" aria-label="Add note" disabled={act.pending}><Icon name="send" className="size-4" /></Btn>
          </form>
        </div>
        <div className="rounded-2xl p-4 ring-1 ring-line">
          <p className="mb-2 text-[11px] font-black tracking-wide text-subtle uppercase">Order journal</p>
          <ul className="max-h-64 divide-y divide-line overflow-y-auto text-[12.5px]">
            {events.map((event, index) => (
              <li key={`${event.kind}:${event.at}:${index}`} className="py-2">
                <strong className="text-ink">{event.title}</strong>
                {event.detail && <p className="break-words text-subtle">{event.detail}</p>}
                <p className="mt-1 text-xs text-subtle">{[event.by, trackingDate(event.at)].filter(Boolean).join(" · ")}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {others.length > 0 && (
        <div className="rounded-2xl ring-1 ring-line">
          <p className="border-b border-line px-4 py-2.5 text-[11px] font-black tracking-wide text-subtle uppercase">
            {o.customer.name}&apos;s other orders · {others.length} · {bdt(others.filter((x) => x.status !== "cancelled").reduce((n, x) => n + x.total, 0))}
          </p>
          <ul className="max-h-48 divide-y divide-line overflow-y-auto">
            {others.map((x) => (
              <li key={x.id}>
                <button onClick={() => act.open(x.id)} className="flex w-full items-center gap-3 px-4 py-2 text-left text-[12.5px] hover:bg-soft">
                  <b className="text-tile-navy">{x.id}</b>
                  <span className="text-subtle">{date(x.createdAt)}</span>
                  <span className="ml-auto font-bold tabular-nums">{bdt(x.total)}</span>
                  <Pill tone={x.status}>{statusLabel[x.status]}</Pill>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Every step of every order (and every payment), newest first. */
function NewQuote({ products, exec, pending, onDone }: { products: PickProduct[]; exec: Exec; pending: boolean; onDone: () => void }) {
  const [lines, setLines] = useState<Line[]>([]);
  return (
    <form
      className="grid gap-3 sm:grid-cols-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.currentTarget));
        const r = await exec(() => createQuote({ ...f, lines: lines.map(({ name, qty, price }) => ({ name, qty, price })) }), "Quotation created");
        if (r.ok) onDone();
      }}
    >
      <Field label="Customer / organisation"><input name="name" required maxLength={80} className={input} /></Field>
      <Field label="Phone"><input name="phone" required maxLength={20} className={input} /></Field>
      <Field label="Email (optional)"><input name="email" type="email" className={input} /></Field>
      <div className="sm:col-span-3"><p className="mb-1.5 text-[11.5px] font-black tracking-wide text-subtle uppercase">Lines</p><LinesEditor lines={lines} setLines={setLines} products={products} free /></div>
      <Field label="Terms / note" className="sm:col-span-3"><textarea name="note" maxLength={400} className={textarea} placeholder="e.g. Delivery within 5 working days. 50% advance." /></Field>
      <div className="flex justify-end gap-2 sm:col-span-3">
        <Btn onClick={onDone}>Cancel</Btn>
        <Btn type="submit" tone="primary" disabled={pending || !lines.length}>Save quotation</Btn>
      </div>
    </form>
  );
}

function Quotes({ quotes, exec, isAdmin, canEmail, pending, onPreview }: { quotes: Quote[]; exec: Exec; isAdmin: boolean; canEmail: boolean; pending: boolean; onPreview: (document: DocumentRequest) => void }) {
  if (!quotes.length) return <Card><Empty>No quotations yet. Create one for labs, clubs and bulk buyers.</Empty></Card>;
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {quotes.map((q) => {
        const total = q.lines.reduce((n, l) => n + l.qty * l.price, 0);
        return (
          <Card key={q.id}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[15px] font-black text-ink">{q.id}</p>
                <p className="text-[12px] font-semibold text-subtle">{date(q.createdAt)} · {q.customer.name}</p>
              </div>
              <Pill tone={q.status === "accepted" ? "delivered" : q.status === "sent" ? "confirmed" : "pending"}>{q.status}</Pill>
            </div>
            <ul className="my-3 space-y-1 text-[12.5px]">
              {q.lines.slice(0, 4).map((l, i) => <li key={i} className="flex justify-between gap-2"><span className="truncate text-ink-2">{l.qty} × {l.name}</span><span className="tabular-nums">{bdt(l.qty * l.price)}</span></li>)}
              {q.lines.length > 4 && <li className="text-subtle">+ {q.lines.length - 4} more</li>}
            </ul>
            <p className="border-t border-line pt-2 text-right text-[15px] font-black text-ink tabular-nums">{bdt(total)}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Btn size="sm" onClick={() => onPreview({ kind: "quotation", quote: q })}>View quotation</Btn>
              {canEmail && q.customer.email && !q.sample && q.status !== "draft" && <Btn size="sm" disabled={pending} onClick={() => exec(() => emailDocument("quotation", q.id))}><Icon name="mail-check" className="size-3.5 text-brand" /> Email PDF</Btn>}
              {isAdmin && q.status === "draft" && <Btn size="sm" tone="accent" disabled={pending} onClick={() => exec(() => setQuoteStatus({ id: q.id, status: "approved" }), "Quotation approved")}>Approve</Btn>}
              {isAdmin && q.status === "approved" && <Btn size="sm" tone="soft" disabled={pending} onClick={() => exec(() => setQuoteStatus({ id: q.id, status: "sent" }), "Marked as sent outside MakerBangla")}>Record external send</Btn>}
              {isAdmin && q.status === "sent" && <Btn size="sm" tone="accent" disabled={pending} onClick={() => exec(() => setQuoteStatus({ id: q.id, status: "accepted" }), "Customer acceptance recorded")}>Record acceptance</Btn>}
              {isAdmin && <ConfirmButton size="icon" label="Delete quotation" onConfirm={() => exec(() => deleteQuote({ id: q.id }), "Quotation deleted")} className="ml-auto" />}
            </div>
          </Card>
        );
      })}
    </div>
  );
}
