"use server";

import { hasBackend } from "@/lib/backend";
import { updateTag } from "next/cache";

import { z } from "zod";
import { normalizeBdPhone } from "@/lib/order";
import { getDeliveryOptions } from "@/lib/delivery";
import { deliveryIds } from "@/lib/site";
import { bdt, dhakaDate } from "@/lib/utils";
import { idOf, money, run, str, UserError, teamMutation, teamRequest } from "../action";
import { log, mutate } from "../db";
import { canDeleteOrder, couriers, moneyLeft, orderStatuses, type DashOrder, type OrderJournalEntry, type OrderRefund, type OrderStatus } from "../types";

const byId = (db: { orders: DashOrder[] }, id: string) => {
  const o = db.orders.find((x) => x.id === id);
  if (!o) throw new UserError("That order no longer exists.");
  return o;
};
const ids = z.array(idOf).min(1).max(500).transform((items) => [...new Set(items)]);
const stamp = (o: DashOrder, status: OrderStatus, by: string, note?: string) => {
  o.status = status;
  o.history.push({ status, at: new Date().toISOString(), by, ...(note ? { note } : {}) });
};
const record = (order: DashOrder, kind: OrderJournalEntry["kind"], by: string, text: string) => {
  (order.journal ??= []).push({ kind, by, text, at: new Date().toISOString() });
};
/** Next step after approval. Pickup orders skip "on the way": packed → handed over. */
const nextOf = (o: DashOrder): OrderStatus | null =>
  o.status === "confirmed" ? "packed" : o.status === "packed" ? (o.delivery.id === "pickup" ? "delivered" : "shipped") : o.status === "shipped" ? "delivered" : null;

/** Owner approval: new orders become "Approved" and go to the team member with the fewest open orders. */
export async function approveOrders(input: { ids: string[] }) {
  if (hasBackend()) return teamMutation<number>("/orders/approve", input, "POST");
  return run("admin", z.object({ ids }), input, ({ ids }, user) =>
    mutate((db) => {
      const staff = db.employees.filter((e) => e.active && e.access.includes("orders"));
      const load = (id: string) => db.orders.filter((o) => o.assignee === id && ["confirmed", "packed", "shipped"].includes(o.status)).length;
      let n = 0;
      for (const id of ids) {
        const o = db.orders.find((x) => x.id === id);
        if (!o || o.status !== "pending") continue;
        stamp(o, "confirmed", user.name);
        if (!o.assignee || (o.assignee !== "admin" && !staff.some((employee) => employee.id === o.assignee))) {
          const handler = staff.length ? staff.reduce((a, b) => (load(b.id) < load(a.id) ? b : a)) : undefined;
          o.assignee = handler?.id ?? "admin";
          record(o, "assignment", user.name, `Assigned to ${handler?.name ?? "the owner"}`);
        }
        n++;
      }
      if (!n) throw new UserError("Nothing to approve — those orders were already handled.");
      log(db, user.name, `approved ${n} order${n > 1 ? "s" : ""}`);
      return n;
    }),
  );
}

/**
 * Owner decision: reject a new order, cancel an open one, or record a return of a delivered one — with a reason the
 * team can see. Every payment must be refunded (and recorded) first.
 */
export async function cancelOrder(input: { id: string; reason: string; returned?: boolean }) {
  if (hasBackend()) {
    const result = await teamMutation<null>(`/orders/${encodeURIComponent(input.id)}/cancel`, input, "POST");
    if (result.ok) updateTag("catalog");
    return result;
  }
  return run("admin", z.object({ id: idOf, reason: str(200, 2, "Reason"), returned: z.boolean().optional() }), input, ({ id, reason, returned }, user) =>
    mutate((db) => {
      const o = byId(db, id);
      if (o.status === "cancelled") throw new UserError("This order is already cancelled.");
      const owed = moneyLeft(o);
      if (owed > 0) throw new UserError(`Record the refund of ${bdt(owed)} for this order before cancelling it.`);
      if (o.status === "shipped" && !returned) throw new UserError("Confirm the parcel is back in stock before cancelling.");
      if (o.status === "delivered" && !returned) throw new UserError("Confirm the customer returned the items before recording the return.");
      const verb = o.status === "pending" ? "rejected" : o.status === "delivered" ? "recorded a return of" : "cancelled";
      if (o.status === "delivered") record(o, "tracking", user.name, "Recorded the customer return; the items are back in stock.");
      o.cancelReason = reason;
      stamp(o, "cancelled", user.name, reason);
      log(db, user.name, `${verb} ${o.id}`);
      return null;
    }),
  );
}

/** One click: move approved orders one step on (packed → on the way → delivered). Shipping needs a courier. */
export async function advanceOrders(input: { ids: string[]; courier?: string; tracking?: string; expectedStatus?: OrderStatus; confirmPayment?: boolean }) {
  if (hasBackend()) return teamMutation<number>("/orders/advance", input, "POST");
  const schema = z.object({ ids, courier: z.enum(couriers).optional(), tracking: str(40).optional(), expectedStatus: z.enum(orderStatuses).optional(), confirmPayment: z.boolean().default(false) });
  return run("orders", schema, input, ({ ids, courier, tracking, expectedStatus, confirmPayment }, user) =>
    mutate((db) => {
      if (confirmPayment && ids.length !== 1) throw new UserError("Confirm the cash received for each order separately.");
      let n = 0;
      for (const id of ids) {
        const o = byId(db, id);
        if (expectedStatus && o.status !== expectedStatus) throw new UserError(`${o.id} has already changed. Refresh the order before continuing.`);
        if (o.status === "pending") throw new UserError(`${o.id} is waiting for the owner's approval.`);
        const next = nextOf(o);
        if (!next) continue;
        if (next === "shipped") {
          if (!courier) throw new UserError("Choose the courier that's taking the parcel.");
          o.courier = { name: courier, ...(tracking && ids.length === 1 ? { tracking } : {}) };
        }
        stamp(o, next, user.name, next === "shipped" ? `${courier}${o.courier?.tracking ? ` · ${o.courier.tracking}` : ""}` : undefined);
        const paid = o.payments.reduce((m, p) => m + p.amount, 0);
        if (confirmPayment && next !== "delivered") throw new UserError("Cash collection can be confirmed when the order is delivered.");
        if (next === "delivered" && confirmPayment && paid < o.total) o.payments.push({ amount: o.total - paid, method: o.delivery.id === "pickup" ? "Cash at pickup" : "Cash on delivery", at: new Date().toISOString(), by: user.name });
        n++;
      }
      if (!n) throw new UserError("Those orders are already complete.");
      log(db, user.name, n === 1 ? `moved ${ids[0]} to ${db.orders.find((o) => o.id === ids[0])?.status}` : `moved ${n} orders one step on`);
      return n;
    }),
  );
}

/** Owner: hand orders to a team member. */
export async function assignOrders(input: { ids: string[]; assignee: string }) {
  if (hasBackend()) return teamMutation<null>("/orders/assign", input, "POST");
  return run("admin", z.object({ ids, assignee: idOf }), input, ({ ids, assignee }, user) =>
    mutate((db) => {
      const e = db.employees.find((x) => x.id === assignee && x.active && x.access.includes("orders"));
      if (assignee !== "admin" && !e) throw new UserError("Pick a team member who has access to orders.");
      const orders = ids.map((id) => byId(db, id));
      if (orders.some((order) => order.status === "cancelled" || order.status === "delivered")) throw new UserError("Completed and cancelled orders retain their original handler.");
      for (const order of orders) {
        if (order.assignee === assignee) continue;
        order.assignee = assignee;
        record(order, "assignment", user.name, `Assigned to ${e?.name ?? "the owner"}`);
      }
      log(db, user.name, `assigned ${ids.length} order${ids.length > 1 ? "s" : ""} to ${e?.name ?? "themself"}`);
      return null;
    }),
  );
}

export async function addOrderNote(input: { id: string; text: string }) {
  if (hasBackend()) return teamMutation<null>(`/orders/${encodeURIComponent(input.id)}/notes`, input, "POST");
  return run("orders", z.object({ id: idOf, text: str(300, 1, "Note") }), input, ({ id, text }, user) =>
    mutate((db) => {
      const o = byId(db, id);
      (o.notes ??= []).push({ at: new Date().toISOString(), by: user.name, text });
      return null;
    }),
  );
}

export async function updateOrderTracking(input: { id: string; courier: string; tracking?: string }) {
  if (hasBackend()) return teamMutation<null>(`/orders/${encodeURIComponent(input.id)}/tracking`, { courier: input.courier, tracking: input.tracking }, "PATCH");
  return run("orders", z.object({ id: idOf, courier: z.enum(couriers), tracking: str(40).optional() }), input, ({ id, courier, tracking }, user) =>
    mutate((db) => {
      const order = byId(db, id);
      if (order.delivery.id === "pickup" || (order.status !== "shipped" && order.status !== "delivered")) throw new UserError("Tracking can be edited after a courier shipment is dispatched.");
      if (order.courier?.name === courier && (order.courier.tracking ?? "") === (tracking ?? "")) return null;
      order.courier = { name: courier, ...(tracking ? { tracking } : {}) };
      record(order, "tracking", user.name, tracking ? `${courier} · ${tracking}` : `${courier} · consignment number cleared`);
      return null;
    }),
  );
}

export async function addPayment(input: { id: string; amount: number; method: string }) {
  if (hasBackend()) return teamMutation<{ paymentIndex: number }>(`/orders/${encodeURIComponent(input.id)}/payments`, input, "POST");
  return run("orders", z.object({ id: idOf, amount: money.min(1, "Enter an amount."), method: str(40, 1, "Method") }), input, ({ id, amount, method }, user) =>
    mutate((db) => {
      const o = byId(db, id);
      if (o.status === "pending" || o.status === "cancelled") throw new UserError("Payments require an approved, open invoice.");
      const due = o.total - o.payments.reduce((n, p) => n + p.amount, 0);
      if (amount > due) throw new UserError(`Only BDT ${due.toLocaleString("en-IN")} is due on this order.`);
      o.payments.push({ amount, method, at: new Date().toISOString(), by: user.name });
      log(db, user.name, `recorded BDT ${amount.toLocaleString("en-IN")} (${method}) on ${o.id}`);
      return { paymentIndex: o.payments.length - 1 };
    }),
  );
}

export async function recordOrderRefund(orderId: string, input: Pick<OrderRefund, "id" | "amount" | "method" | "reference" | "reason">) {
  return teamMutation<OrderRefund>(`/orders/${encodeURIComponent(orderId)}/refunds`, input, "POST");
}

/** Deleting changes the books, so only the super admin can do it, and only where no money is left on the order. */
export async function deleteOrders(input: { ids: string[] }) {
  if (hasBackend()) {
    const result = await teamMutation<null>("/orders/delete", input, "POST");
    if (result.ok) updateTag("catalog");
    return result;
  }
  return run("admin", z.object({ ids }), input, ({ ids }, user) =>
    mutate((db) => {
      const picked = db.orders.filter((o) => ids.includes(o.id));
      if (!picked.length) throw new UserError("Those orders no longer exist.");
      if (!picked.every(canDeleteOrder)) throw new UserError("Only new orders without payments, and cancelled orders with every payment refunded, can be deleted. Cancel the order first.");
      db.orders = db.orders.filter((o) => !ids.includes(o.id));
      log(db, user.name, `deleted ${picked.length} order${picked.length === 1 ? "" : "s"}`);
      return null;
    }),
  );
}

/** Removes every cancelled order that has no money left on it. */
export async function clearCancelled() {
  if (hasBackend()) {
    const result = await teamMutation<number>("/orders/clear-cancelled", undefined, "POST");
    if (result.ok) updateTag("catalog");
    return result;
  }
  return run("admin", z.null(), null, (_, user) =>
    mutate((db) => {
      const gone = db.orders.filter((o) => o.status === "cancelled" && canDeleteOrder(o));
      if (!gone.length) return 0;
      db.orders = db.orders.filter((o) => !gone.includes(o));
      log(db, user.name, `cleared ${gone.length} cancelled order${gone.length === 1 ? "" : "s"}`);
      return gone.length;
    }),
  );
}

const newOrder = z.object({
  name: str(80, 2, "Customer name"),
  phone: z.string().transform((s, ctx) => normalizeBdPhone(s) ?? (ctx.addIssue({ code: "custom", message: "Enter a valid Bangladeshi mobile number." }), z.NEVER)),
  email: z.union([z.literal(""), z.email("Enter a valid email.")]).optional(),
  delivery: z.enum(deliveryIds),
  address: str(200).optional(),
  city: str(60).optional(),
  source: z.enum(["phone", "whatsapp", "facebook", "walk-in", "website"]),
  note: str(300).optional(),
  lines: z.array(z.object({ name: str(120, 1, "Item"), sku: str(40), slug: str(80), qty: z.coerce.number().int().min(1).max(999), price: money })).min(1, "Add at least one item.").max(50),
  discount: z.union([z.literal(""), money]).optional().transform((v) => (v === "" || v === undefined ? 0 : v)),
  /** Invoice mode: money taken now and whether the goods were handed over. */
  paidNow: z.union([z.literal(""), money]).optional().transform((v) => (v === "" || v === undefined ? 0 : v)),
  method: str(40).optional(),
  handedOver: z.boolean().optional(),
});

/** Manual order or invoice (phone, WhatsApp, Facebook, walk-in): optional discount, payment taken now, hand-over. */
export async function createOrder(input: unknown) {
  if (hasBackend()) {
    const result = await teamMutation<string>("/orders", input, "POST");
    if (result.ok) updateTag("catalog");
    return result;
  }
  return run("orders", newOrder, input, async (d, user) => {
    const options = await getDeliveryOptions();
    return mutate((db) => {
      const delivery = options.find((x) => x.id === d.delivery)!;
      const subtotal = d.lines.reduce((n, l) => n + l.price * l.qty, 0);
      if (d.discount > subtotal) throw new UserError("The discount can't be more than the items total.");
      const total = subtotal - d.discount + delivery.fee;
      if (subtotal > 2_147_483_647 || total > 2_147_483_647) throw new UserError("This invoice exceeds the order limit.");
      if (d.paidNow > total) throw new UserError("The payment is more than the invoice total.");
      const now = new Date();
      const at = now.toISOString();
      const status: OrderStatus = d.handedOver ? "delivered" : "confirmed";
      const id = `MB-${dhakaDate(now).slice(2).replace(/-/g, "")}-${crypto.randomUUID().slice(0, 5).toUpperCase()}`;
      db.orders.unshift({
        id, createdAt: now.toISOString(),
        customer: { name: d.name, phone: d.phone, ...(d.email ? { email: d.email } : {}) },
        delivery: { id: delivery.id, label: delivery.label, fee: delivery.fee, ...(delivery.id === "pickup" ? {} : { address: d.address, city: d.city }) },
        payment: delivery.id === "pickup" ? "Pay at pickup" : "Cash on delivery",
        ...(d.note ? { note: d.note } : {}),
        lines: d.lines, subtotal, total, demo: false,
        ...(d.discount ? { discount: d.discount } : {}),
        status, source: d.source,
        payments: d.paidNow ? [{ amount: d.paidNow, method: d.method || "Cash", at, by: user.name }] : [],
        history: [{ status: "confirmed" as const, at, by: user.name }, ...(status === "delivered" ? [{ status, at, by: user.name }] : [])],
      });
      log(db, user.name, `created ${d.handedOver || d.paidNow ? "invoice" : "order"} ${id}`);
      return id;
    });
  });
}

// ——— Quotations ———
const quoteSchema = z.object({
  name: str(80, 2, "Customer name"),
  phone: str(20, 6, "Phone"),
  email: z.union([z.literal(""), z.email("Enter a valid email.")]).optional(),
  note: str(400).optional(),
  lines: z.array(z.object({ name: str(120, 1, "Item"), qty: z.coerce.number().int().min(1).max(9999), price: money })).min(1, "Add at least one line.").max(60),
});

export async function createQuote(input: unknown) {
  if (hasBackend()) return teamMutation<string>("/quotes", input, "POST");
  return run("orders", quoteSchema, input, (d, user) =>
    mutate((db) => {
      const n = Math.max(1000, ...db.quotes.map((q) => Number(q.id.slice(2)) || 0)) + 1;
      const id = `Q-${n}`;
      db.quotes.unshift({ id, createdAt: new Date().toISOString(), customer: { name: d.name, phone: d.phone, ...(d.email ? { email: d.email } : {}) }, lines: d.lines, status: "draft", ...(d.note ? { note: d.note } : {}) });
      log(db, user.name, `created quotation ${id}`);
      return id;
    }),
  );
}

export async function setQuoteStatus(input: { id: string; status: string }) {
  if (hasBackend()) return teamMutation<null>(`/quotes/${encodeURIComponent(input.id)}`, input, "PATCH");
  return run("admin", z.object({ id: idOf, status: z.enum(["draft", "approved", "sent", "accepted"]) }), input, ({ id, status }, user) =>
    mutate((db) => {
      const q = db.quotes.find((x) => x.id === id);
      if (!q) throw new UserError("That quotation no longer exists.");
      if (q.status === status) return null;
      if ({ draft: "approved", approved: "sent", sent: "accepted", accepted: undefined }[q.status] !== status) throw new UserError("Approve the quotation, send it, then record customer acceptance.");
      q.status = status;
      log(db, user.name, `marked quotation ${id} as ${status}`);
      return null;
    }),
  );
}

export async function deleteQuote(input: { id: string }) {
  if (hasBackend()) return teamMutation<null>(`/quotes/${encodeURIComponent(input.id)}`, undefined, "DELETE");
  return run("admin", z.object({ id: idOf }), input, ({ id }, user) =>
    mutate((db) => {
      if (!db.quotes.some((q) => q.id === id)) throw new UserError("That quotation no longer exists.");
      db.quotes = db.quotes.filter((q) => q.id !== id);
      log(db, user.name, `deleted quotation ${id}`);
      return null;
    }),
  );
}

const documentInput = z.object({ id: idOf, kind: z.enum(["invoice", "quotation", "receipt", "challan"]), paper: z.enum(["letter", "a4", "thermal"]).optional(), payment: z.number().int().nonnegative().optional() });

export async function getOrderDocument(input: unknown) {
  const parsed = documentInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Choose a valid document." } as const;
  if (!hasBackend()) return run("orders", documentInput, input, () => null);
  const { id, kind, paper = "letter", payment } = parsed.data;
  const query = new URLSearchParams({ paper });
  if (payment !== undefined) query.set("payment", String(payment));
  return teamRequest<{ filename: string; content: string }>(`/documents/${kind}/${id}?${query}`);
}

export async function sendOrderDocument(input: unknown) {
  const parsed = documentInput.pick({ id: true, kind: true }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "Choose a valid document." } as const;
  if (!hasBackend()) return { ok: false, error: "Connect the dashboard backend to send PDF attachments." } as const;
  return teamMutation<{ sent: boolean; alreadySent: boolean }>(`/documents/${parsed.data.kind}/${parsed.data.id}/send`);
}
