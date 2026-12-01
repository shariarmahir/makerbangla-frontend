import Link from "next/link";
import { Approvals, type Decision } from "@/components/dashboard/approvals";
import { Assignments } from "@/components/dashboard/assignments";
import { Calendar, PinnedNotes, TodayAgenda } from "@/components/dashboard/calendar";
import { Icon } from "@/components/dashboard/icon";
import { LeaveCard } from "@/components/dashboard/leave-card";
import { Card, Empty, PageHeader, Pill, Table } from "@/components/dashboard/ui";
import { teamData } from "@/lib/admin/action";
import { requireUser } from "@/lib/admin/auth";
import { readDb } from "@/lib/admin/db";
import { dayKey, dueOf, paidOf, requestNow, sourceLabel, traffic } from "@/lib/admin/metrics";
import { statusLabel, type Db, type TaskStatus, type User } from "@/lib/admin/types";
import { hasBackend } from "@/lib/backend";
import { bdt } from "@/lib/utils";
import { ownerSeat } from "@/lib/admin/super-admin";

export const metadata = { title: "Overview" };

type StaffOverview = Pick<Db, "orders" | "tasks" | "notes" | "leaves"> & {
  team: { id: string; name: string; photo?: string }[];
};
type OwnerOverview = StaffOverview & Pick<Db, "leads" | "products" | "activity" | "quotes"> & {
  traffic: ReturnType<typeof traffic>;
};

const dateLabel = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Dhaka" });
const shortDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Dhaka" });
const activityDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dhaka" });
const countLabel = new Intl.NumberFormat("en-BD");
const linkStyle = "inline-flex min-h-9 items-center gap-2 rounded-lg px-2.5 text-sm font-semibold text-tile-navy hover:bg-soft";
const taskLabel: Record<TaskStatus, string> = { todo: "To do", doing: "In progress", review: "In review", done: "Completed" };

export default async function OverviewPage() {
  const user = await requireUser();
  const now = await requestNow();
  if (!hasBackend()) {
    const db = await readDb();
    const team = [ownerSeat(db), ...db.employees.filter((person) => person.active).map(({ id, name, photo }) => ({ id, name, photo }))];
    if (user.role === "admin") return <AdminOverview db={{ ...db, team, traffic: traffic(db, now, 30) }} user={user} now={now} />;
    return <StaffHome db={{ ...db, team }} user={user} now={now} />;
  }

  const isOwner = user.role === "admin";
  const workspace = Promise.all([
    isOwner || user.access.includes("orders") ? teamData<Db["orders"]>("/orders") : [],
    teamData<Db["tasks"]>("/tasks"),
    teamData<Db["notes"]>("/notes"),
    teamData<Db["leaves"]>("/leaves"),
    teamData<StaffOverview["team"]>("/people"),
  ]).then(([orders, tasks, notes, leaves, team]) => ({ orders, tasks, notes, leaves, team }));

  if (!isOwner) return <StaffHome db={await workspace} user={user} now={now} />;

  const [db, leads, products, activity, statistics, quotes] = await Promise.all([
    workspace,
    teamData<Db["leads"]>("/leads"),
    teamData<Db["products"]>("/products"),
    teamData<Db["activity"]>("/activity"),
    teamData<OwnerOverview["traffic"]>("/metrics/traffic?days=30"),
    teamData<Db["quotes"]>("/quotes"),
  ]);
  return <AdminOverview db={{ ...db, leads, products, activity, quotes, traffic: statistics }} user={user} now={now} />;
}

function OverviewMetrics({ entries }: { entries: { label: string; value: string; detail: string; href: string }[] }) {
  return (
    <section aria-label="Key totals" className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line xl:grid-cols-4">
      {entries.map(({ label, value, detail, href }) => (
        <Link key={label} href={href} className="relative block min-w-0 bg-white px-3 py-3 text-ink transition-colors hover:bg-soft focus-visible:z-10 sm:px-5 sm:py-4">
          <span className="flex items-center justify-between gap-2 text-sm font-semibold text-subtle">
            {label}<Icon name="arrow-right" className="size-4 text-tile-navy" />
          </span>
          <strong className="mt-2 block break-words text-xl font-bold tracking-tight tabular-nums sm:text-2xl">{value}</strong>
          <span className="mt-1 block text-xs leading-relaxed text-subtle">{detail}</span>
        </Link>
      ))}
    </section>
  );
}

function WorkspaceLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} className={linkStyle}>{children}<Icon name="arrow-right" className="size-3.5" /></Link>;
}

const fulfilment = [
  { status: "pending", label: "Awaiting approval", action: "Review new orders" },
  { status: "confirmed", label: "Ready to pack", action: "Open approved orders" },
  { status: "packed", label: "Ready for handoff", action: "Open packed orders" },
  { status: "shipped", label: "With courier", action: "Open shipped orders" },
] as const;

function AdminOverview({ db, user, now }: { db: OwnerOverview; user: User; now: number }) {
  const today = dayKey(now);
  const month = today.slice(0, 7);
  const invoices = db.orders.filter((order) => order.status !== "cancelled" && order.status !== "pending" && dueOf(order) > 0);
  const receivable = invoices.reduce((sum, order) => sum + dueOf(order), 0);
  const cash = db.orders.flatMap((order) => order.payments).reduce((sum, payment) => (dayKey(Date.parse(payment.at)).startsWith(month) ? sum + payment.amount : sum), 0);
  const lowStock = db.products.filter((product) => product.stock > 0 && product.stock <= 5).length;
  const reviews = db.tasks.filter((task) => task.status === "review").length;
  const draft = db.quotes.filter((quote) => quote.status === "draft").length;
  const ready = db.quotes.filter((quote) => quote.status === "approved").length;
  const pendingOrders = db.orders.filter((order) => order.status === "pending");
  const team = new Map(db.team.map((person) => [person.id, person.name]));
  const decisions: Decision[] = [
    ...pendingOrders.map((order): Decision => ({ kind: "order", id: order.id, title: order.customer.name, sub: `${order.id} · ${sourceLabel(order.source)}`, amount: order.total, at: order.createdAt })),
    ...db.leaves.filter((leave) => leave.status === "pending").map((leave): Decision => ({ kind: "leave", id: leave.id, title: team.get(leave.employeeId) ?? "Team member", sub: `${leave.from}${leave.to !== leave.from ? ` to ${leave.to}` : ""} · ${leave.reason}`, at: leave.createdAt })),
    ...db.leads.filter((lead) => !lead.approved && lead.status === "new").map((lead): Decision => ({ kind: "lead", id: lead.id, title: lead.name, sub: [lead.org, sourceLabel(lead.source), lead.country].filter(Boolean).join(" · "), amount: lead.value, at: lead.createdAt })),
  ].sort((a, b) => b.at.localeCompare(a.at));
  const notes = db.notes.filter((note) => note.owner === user.id);
  const sourceSummary = db.traffic.sources.slice(0, 4);
  const recentOrders = [...db.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 7);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4 rounded-2xl bg-tile-navy p-5 text-white sm:p-7">
        <div>
          <p className="mb-1.5 text-xs font-semibold text-tile-yellow">{dateLabel.format(now)}</p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">Operations overview</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
        <Link href="/dashboard/orders?tab=history" className="inline-flex min-h-10 items-center rounded-lg border border-white/35 px-3.5 text-sm font-semibold hover:bg-white/10">Order journal</Link>
        <Link href="/dashboard/invoices?new=1" className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-tile-yellow px-3.5 text-sm font-bold text-tile-navy hover:bg-tile-butter">
          <Icon name="plus" className="size-4" /> Create invoice
        </Link>
        </div>
      </header>

      <OverviewMetrics entries={[
        { label: "Cash collected", value: bdt(cash), detail: "This month", href: "/dashboard/finance" },
        { label: "Outstanding invoices", value: bdt(receivable), detail: `${countLabel.format(invoices.length)} with a balance`, href: "/dashboard/invoices" },
        { label: "Low stock", value: countLabel.format(lowStock), detail: "Products with one to five units left", href: "/dashboard/products?stock=low" },
        { label: "Task reviews", value: countLabel.format(reviews), detail: "Submissions awaiting a decision", href: "/dashboard/tasks?status=review#assignments" },
      ]} />

      <div className="grid gap-4 xl:grid-cols-[1.25fr_1fr]">
        <Card title="Approvals" action={<Pill tone={decisions.length ? "pending" : "neutral"}>{decisions.length} pending</Pill>}>
          <Approvals items={decisions} />
        </Card>
        <Card title="Order fulfilment" action={<WorkspaceLink href="/dashboard/orders?tab=board">Open board</WorkspaceLink>}>
          <ul className="divide-y divide-line">
            {fulfilment.map(({ status, label, action }) => {
              const count = db.orders.filter((order) => order.status === status).length;
              return (
                <li key={status}>
                  <Link href={`/dashboard/orders?status=${status}`} aria-label={`${action}, ${count} orders`} className="flex min-h-11 items-center gap-3 px-1 text-sm hover:bg-soft sm:px-2">
                    <span className="flex-1 font-semibold text-ink">{label}</span>
                    <Pill tone={count && status === "pending" ? "pending" : "neutral"}>{count}</Pill>
                    <Icon name="arrow-right" className="size-4 text-subtle" />
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
            <WorkspaceLink href="/dashboard/orders?status=delivered">Delivered</WorkspaceLink>
            <WorkspaceLink href="/dashboard/orders?tab=products">Track products by SKU</WorkspaceLink>
          </div>
        </Card>
      </div>

      <Card title="Recent orders" action={<WorkspaceLink href="/dashboard/orders">All orders</WorkspaceLink>}>
        {recentOrders.length === 0 ? <Empty>No orders yet.</Empty> : (
          <Table head={["Order", "Customer", "Total", "Paid", "Status"]}>
            {recentOrders.map((order) => (
              <tr key={order.id}>
                <td>
                  <Link href={`/dashboard/orders?order=${encodeURIComponent(order.id)}`} className="font-semibold text-brand-strong hover:underline">{order.id}</Link>
                  <time dateTime={order.createdAt} className="block text-xs text-subtle">{shortDate.format(Date.parse(order.createdAt))}</time>
                </td>
                <td>{order.customer.name}</td>
                <td className="font-semibold text-ink tabular-nums">{bdt(order.total)}</td>
                <td className="tabular-nums">{bdt(paidOf(order))}</td>
                <td><Pill tone={order.status}>{statusLabel[order.status]}</Pill></td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card title="Sales documents">
          <p className="text-sm text-subtle">{draft} quotations to approve and {ready} ready to send.</p>
          <div className="mt-2 flex flex-wrap gap-x-2">
            <WorkspaceLink href="/dashboard/orders?tab=quotes">Quotations</WorkspaceLink>
            <WorkspaceLink href="/dashboard/invoices">Invoices & receipts</WorkspaceLink>
          </div>
        </Card>
        <Card title="Marketing · last 30 days">
          <p className="text-sm text-subtle"><strong className="font-bold text-ink">{countLabel.format(db.traffic.totalVisits)} visits</strong><span className="mx-2 text-subtle">·</span>{countLabel.format(db.traffic.returning)} returning</p>
          {sourceSummary.length > 0 && (
            <dl className="my-2 grid grid-cols-[1fr_auto] gap-x-2 gap-y-1 text-sm">
              {sourceSummary.map(([source, count]) => (
                <div key={source} className="contents"><dt className="truncate text-subtle">{sourceLabel(source)}</dt><dd className="text-right font-semibold tabular-nums">{countLabel.format(count)}</dd></div>
              ))}
            </dl>
          )}
          <div className="mt-2 flex flex-wrap gap-x-2">
            <WorkspaceLink href="/dashboard/promotions">Promotions</WorkspaceLink>
            <WorkspaceLink href="/dashboard/clients">Clients & leads</WorkspaceLink>
          </div>
        </Card>
        <Card title="Team & access">
          <TodayAgenda notes={notes} today={today} />
          <div className="mt-2 flex flex-wrap gap-x-2">
            <WorkspaceLink href="/dashboard/tasks">Tasks & calendar</WorkspaceLink>
            <WorkspaceLink href="/dashboard/team">Manage people</WorkspaceLink>
          </div>
        </Card>
      </div>

      <Card title="Recent activity">
        {db.activity.length === 0 ? <Empty>Dashboard changes will appear here.</Empty> : (
          <ul className="divide-y divide-line">
            {db.activity.slice(0, 7).map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1 py-2.5 text-sm">
                <p className="min-w-0 break-words text-ink-2"><strong className="text-ink">{entry.who}</strong> {entry.text}</p>
                <time dateTime={entry.at} className="text-xs text-subtle">{activityDate.format(Date.parse(entry.at))}</time>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function StaffHome({ db, user, now }: { db: StaffOverview; user: User; now: number }) {
  const today = dayKey(now);
  const assigned = db.tasks.filter((task) => task.assignee === user.id);
  const active = assigned.filter((task) => task.status !== "done" && task.response !== "declined");
  const deadlines = active.filter((task) => task.status !== "review" && task.response !== "pending");
  const overdue = deadlines.filter((task) => task.due && task.due < today).length;
  const queue = user.access.includes("orders") ? db.orders.filter((order) => order.assignee === user.id && ["confirmed", "packed", "shipped"].includes(order.status)) : [];
  const notes = db.notes.filter((note) => note.owner === user.id);
  const events = db.notes.filter((note) => note.owner === user.id || (note.owner === "admin" && (note.audience === "team" || note.audience === user.id)));
  return (
    <div className="space-y-5">
      <PageHeader title="My workspace" description={dateLabel.format(now)}>
        <WorkspaceLink href="/dashboard/tasks">Tasks & calendar</WorkspaceLink>
      </PageHeader>
      <Assignments tasks={assigned.filter((task) => task.response === "pending")} from={Object.fromEntries(db.team.map((person) => [person.id, person.name]))} />
      <OverviewMetrics entries={[
        { label: "Open tasks", value: countLabel.format(active.length), detail: "Assigned to you", href: "/dashboard/tasks" },
        { label: "Due today", value: countLabel.format(deadlines.filter((task) => task.due === today).length), detail: overdue ? `${overdue} overdue` : "No overdue tasks", href: "/dashboard/tasks" },
        { label: "In review", value: countLabel.format(active.filter((task) => task.status === "review").length), detail: "Submitted for approval", href: "/dashboard/tasks?status=review#assignments" },
        { label: "Completed", value: countLabel.format(assigned.filter((task) => task.status === "done").length), detail: "Finished assignments", href: "/dashboard/tasks" },
      ]} />
      <div className="grid gap-4 xl:grid-cols-2">
        <Card title="My tasks" action={<WorkspaceLink href="/dashboard/tasks">Open task board</WorkspaceLink>}>
          {active.length === 0 ? <Empty>No open assignments.</Empty> : (
            <ul className="divide-y divide-line">
              {active.slice(0, 7).map((task) => (
                <li key={task.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <span className="min-w-0 flex-1 break-words font-semibold text-ink">{task.title}{task.due && <span className="block text-xs font-normal text-subtle">Due {shortDate.format(Date.parse(`${task.due}T00:00:00+06:00`))}</span>}</span>
                  <Pill tone={task.response === "pending" ? "pending" : "neutral"}>{task.response === "pending" ? "Awaiting acceptance" : taskLabel[task.status]}</Pill>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Today's agenda"><TodayAgenda notes={events} today={today} /></Card>
      </div>
      {user.access.includes("orders") && (
        <Card title="Orders I'm handling" action={<WorkspaceLink href="/dashboard/orders">Open orders</WorkspaceLink>}>
          {queue.length === 0 ? <Empty>No orders assigned to you right now.</Empty> : (
            <ul className="divide-y divide-line">
              {queue.slice(0, 7).map((order) => (
                <li key={order.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0 break-words font-semibold text-ink">
                    {order.customer.name}
                    <span className="block text-xs font-normal text-subtle">
                      <Link href={`/dashboard/orders?order=${encodeURIComponent(order.id)}`} className="font-semibold text-brand-strong hover:underline">{order.id}</Link> · {bdt(order.total)}
                    </span>
                  </span>
                  <Pill tone={order.status}>{statusLabel[order.status]}</Pill>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
      <div className="grid gap-4 xl:grid-cols-3">
        <Card title="Calendar"><Calendar notes={events} today={today} owner={user.id} compact /></Card>
        <Card title="Pinned notes"><PinnedNotes notes={notes} /></Card>
        <Card title="Leave"><LeaveCard leaves={db.leaves.filter((leave) => leave.employeeId === user.id)} /></Card>
      </div>
    </div>
  );
}
