"use client";

import { useMemo, useState } from "react";
import { orderStatuses, statusLabel, type DashOrder } from "@/lib/admin/types";
import { bdt, cn } from "@/lib/utils";
import { Btn, download, input, toCsv } from "./kit";
import type { PickProduct } from "./lines-editor";
import { Card, Empty, Pill } from "./ui";

const format = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dhaka" });
export const trackingDate = (iso: string) => format.format(new Date(iso));

export const matchesOrder = (o: DashOrder, query: string) => !query ||
  [o.id, o.customer.name, o.customer.phone, o.customer.email, o.courier?.tracking, o.courier?.name, ...o.lines.flatMap((line) => [line.name, line.sku])]
    .some((value) => value?.toLowerCase().includes(query));

const eventLabels = {
  status: "Status", payment: "Payment", assignment: "Assignment", tracking: "Tracking", note: "Team note", document: "Document",
} as const;
type JournalEvent = { kind: keyof typeof eventLabels; at: string; title: string; detail?: string; by?: string; amount?: number };

export function orderTimeline(order: DashOrder): JournalEvent[] {
  const milestones = order.history.length ? order.history.map((event): JournalEvent => ({
    kind: "status", at: event.at, title: statusLabel[event.status], detail: event.note, by: event.by,
  })) : [{ kind: "status" as const, at: order.createdAt, title: "Order recorded" }];
  return [
    ...milestones,
    ...order.payments.map((payment): JournalEvent => ({
      kind: "payment", at: payment.at, title: `${bdt(payment.amount)} received`, detail: payment.method, by: payment.by, amount: payment.amount,
    })),
    ...(order.notes ?? []).map((note): JournalEvent => ({ kind: "note", at: note.at, title: "Team note", detail: note.text, by: note.by })),
    ...(order.journal ?? []).map((entry): JournalEvent => ({ kind: entry.kind, at: entry.at, title: eventLabels[entry.kind], detail: entry.text, by: entry.by })),
  ].sort((a, b) => b.at.localeCompare(a.at));
}

const pageSize = 20;
function Pages({ page, total, onPage }: { page: number; total: number; onPage: (page: number) => void }) {
  const pages = Math.ceil(total / pageSize);
  if (pages < 2) return null;
  return (
    <nav aria-label="Results pages" className="mt-4 flex flex-wrap items-center gap-2 text-sm text-subtle">
      <Btn size="sm" disabled={page === 0} onClick={() => onPage(page - 1)}>Previous</Btn>
      <span>Page {page + 1} of {pages}</span>
      <Btn size="sm" disabled={page >= pages - 1} onClick={() => onPage(page + 1)}>Next</Btn>
    </nav>
  );
}

export function OrderHistory({ orders, onOpen }: { orders: DashOrder[]; onOpen: (id: string) => void }) {
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("all");
  const [page, setPage] = useState(0);
  const events = useMemo(() => orders.flatMap((order) => orderTimeline(order).map((event) => ({ ...event, order }))).sort((a, b) => b.at.localeCompare(a.at)), [orders]);
  const query = search.trim().toLowerCase();
  const results = events.filter((event) => (kind === "all" || event.kind === kind) &&
    (matchesOrder(event.order, query) || `${event.title} ${event.detail ?? ""} ${event.by ?? ""}`.toLowerCase().includes(query)));
  const current = Math.min(page, Math.max(0, Math.ceil(results.length / pageSize) - 1));

  return (
    <Card title="Order journal" action={<Btn size="sm" disabled={!results.length} onClick={() => download("order-journal.csv", toCsv([
      ["Timestamp", "Order", "Category", "Event", "Details", "Amount", "Recorded by"],
      ...results.map((event) => [event.at, event.order.id, eventLabels[event.kind], event.title, event.detail, event.amount, event.by]),
    ]))}>Export CSV</Btn>}>
      <div className="mb-4 flex flex-wrap gap-2">
        <input type="search" aria-label="Search order journal" placeholder="Order, SKU, tracking or event" className={cn(input, "sm:max-w-xs")} value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} />
        <select aria-label="Event type" className={cn(input, "sm:w-44")} value={kind} onChange={(e) => { setKind(e.target.value); setPage(0); }}>
          <option value="all">All events</option>
          {Object.entries(eventLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
        </select>
      </div>
      {results.length ? (
        <ul className="divide-y divide-line">
          {results.slice(current * pageSize, (current + 1) * pageSize).map((event, index) => (
            <li key={`${event.order.id}:${event.at}:${index}`} className="flex flex-wrap items-start gap-2 py-3">
              <div className="min-w-0 flex-1">
                <strong className="break-words text-sm text-ink">{event.title}</strong>
                {event.detail && <p className="mt-1 whitespace-pre-wrap break-words text-sm text-subtle">{event.detail}</p>}
                <p className="mt-1 text-xs text-subtle">{[event.order.id, event.by, trackingDate(event.at)].filter(Boolean).join(" · ")}</p>
              </div>
              <Btn size="sm" tone="soft" onClick={() => onOpen(event.order.id)} aria-label={`View order ${event.order.id}`}>View order</Btn>
            </li>
          ))}
        </ul>
      ) : <Empty>No events match your search.</Empty>}
      <Pages page={current} total={results.length} onPage={setPage} />
    </Card>
  );
}

type Line = DashOrder["lines"][number];
type ProductEntry = { key: string; name: string; sku: string; stock?: number; orders: { order: DashOrder; quantity: number }[]; open: number; delivered: number };
const productKey = (line: Line) => line.sku.trim().toLowerCase() || line.slug.trim().toLowerCase() || line.name.trim().toLowerCase();

function productEntries(orders: DashOrder[], products: PickProduct[]) {
  const catalogue = new Map(products.flatMap((product) => [[product.slug, product], [product.sku.trim().toLowerCase(), product]] as const));
  const entries = new Map<string, ProductEntry>();
  for (const order of orders) {
    const quantities = new Map<string, { line: Line; quantity: number }>();
    for (const line of order.lines) {
      const key = productKey(line);
      const previous = quantities.get(key);
      quantities.set(key, { line, quantity: (previous?.quantity ?? 0) + line.qty });
    }
    for (const [key, { line, quantity }] of quantities) {
      const item = catalogue.get(key) ?? catalogue.get(line.slug);
      const entry = entries.get(key) ?? { key, name: item?.name ?? line.name, sku: line.sku, stock: item?.stock, orders: [], open: 0, delivered: 0 };
      entry.orders.push({ order, quantity });
      if (order.status === "delivered") entry.delivered += quantity;
      else if (order.status !== "cancelled") entry.open += quantity;
      entries.set(key, entry);
    }
  }
  return [...entries.values()].sort((a, b) => b.open - a.open || a.name.localeCompare(b.name));
}

export function ProductTracking({ orders, products, onOpen }: { orders: DashOrder[]; products: PickProduct[]; onOpen: (id: string) => void }) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(0);
  const items = useMemo(() => productEntries(orders, products), [orders, products]);
  const product = items.find((item) => item.key === selected);
  const query = search.trim().toLowerCase();
  const matches = items.filter((item) => `${item.name} ${item.sku}`.toLowerCase().includes(query));
  const rows = (product?.orders ?? []).filter(({ order }) => status === "all" || status === order.status)
    .sort((a, b) => b.order.createdAt.localeCompare(a.order.createdAt));
  const current = Math.min(page, Math.max(0, Math.ceil((product ? rows.length : matches.length) / pageSize) - 1));

  return product ? (
    <Card title={product.name} action={<Btn size="sm" onClick={() => { setSelected(""); setPage(0); }}>All products</Btn>}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-subtle">{[product.sku, `${product.open} open units`, `${product.delivered} delivered`, product.stock === undefined ? "Catalogue stock unavailable" : `${product.stock} in catalogue`].filter(Boolean).join(" · ")}</p>
        <select aria-label="Order status" className={cn(input, "sm:w-44")} value={status} onChange={(e) => { setStatus(e.target.value); setPage(0); }}>
          <option value="all">All statuses</option>
          {orderStatuses.map((state) => <option value={state} key={state}>{statusLabel[state]}</option>)}
        </select>
      </div>
      {rows.length ? <ul className="divide-y divide-line">
        {rows.slice(current * pageSize, (current + 1) * pageSize).map(({ order, quantity }) => (
          <li key={order.id} className="flex flex-wrap items-center gap-2 py-3">
            <div className="min-w-0 flex-1">
              <strong className="text-sm text-ink">{order.id}</strong>
              <p className="mt-1 break-words text-xs text-subtle">{[trackingDate(order.createdAt), order.courier?.name, order.courier?.tracking].filter(Boolean).join(" · ")}</p>
            </div>
            <span className="text-sm text-subtle">{quantity} {quantity === 1 ? "unit" : "units"}</span>
            <Pill tone={order.status}>{statusLabel[order.status]}</Pill>
            <Btn size="sm" tone="soft" onClick={() => onOpen(order.id)} aria-label={`View order ${order.id}`}>View</Btn>
          </li>
        ))}
      </ul> : <Empty>No linked orders match this status.</Empty>}
      <Pages page={current} total={rows.length} onPage={setPage} />
    </Card>
  ) : (
    <Card title="Track products by SKU">
      <input type="search" aria-label="Find product by name or SKU" placeholder="Search product name or SKU" className={cn(input, "mb-4 sm:max-w-sm")} value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} />
      {matches.length ? <ul className="divide-y divide-line">
        {matches.slice(current * pageSize, (current + 1) * pageSize).map((item) => (
          <li key={item.key} className="flex flex-wrap items-center gap-2 py-3">
            <div className="min-w-0 flex-1">
              <strong className="break-words text-sm text-ink">{item.name}</strong>
              <p className="mt-1 text-xs text-subtle">{[item.sku || "No SKU", `${item.open} open units`, `${item.delivered} delivered`].join(" · ")}</p>
            </div>
            <Btn size="sm" tone="soft" onClick={() => { setSelected(item.key); setStatus("all"); setPage(0); }}>View linked orders ({item.orders.length})</Btn>
          </li>
        ))}
      </ul> : <Empty>No ordered products match your search.</Empty>}
      <Pages page={current} total={matches.length} onPage={setPage} />
    </Card>
  );
}
