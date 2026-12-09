import Link from "next/link";
import { CustomerAccounts, TeamManager, type CustomerAccount } from "@/components/dashboard/team-manager";
import { teamSignInPath } from "@/lib/admin/team-path";
import { Card, PageHeader } from "@/components/dashboard/ui";
import { requireUser } from "@/lib/admin/auth";
import { readDb } from "@/lib/admin/db";
import { sections } from "@/lib/admin/types";
import { teamData } from "@/lib/admin/action";
import { hasBackend } from "@/lib/backend";
import type { ComponentProps } from "react";

export const metadata = { title: "Team" };

export default async function TeamPage({ searchParams }: { searchParams: Promise<{ customer?: string; page?: string }> }) {
  await requireUser("admin");
  const params = await searchParams;
  const search = typeof params.customer === "string" ? params.customer.trim().slice(0, 100) : "";
  const requested = Number(params.page);
  const page = Number.isInteger(requested) && requested > 0 && requested <= 1_000_000 ? requested : 1;
  const connected = hasBackend();
  const query = new URLSearchParams({ search, page: String(page) });
  const [{ members, leaves }, accounts] = await Promise.all([
    connected ? teamData<ComponentProps<typeof TeamManager>>("/team") : localTeam(),
    connected ? teamData<{ members: CustomerAccount[]; hasNext: boolean }>(`/members?${query}`) : null,
  ]);
  const pageLink = (index: number) => `/dashboard/team?${new URLSearchParams({ customer: search, page: String(index) })}#customer-accounts`;
  return (
    <>
      <PageHeader title="People & access" />
      <TeamManager members={members} leaves={leaves} signInPath={teamSignInPath()} />
      <section id="customer-accounts" className="mt-6 scroll-mt-28">
        <Card title="Customer accounts" action={accounts && <form action="/dashboard/team#customer-accounts" className="flex flex-wrap gap-2">
          <input name="customer" type="search" maxLength={100} defaultValue={search} aria-label="Search customer accounts" placeholder="Customer name or email" className="min-h-9 rounded-xl border border-line px-3 text-sm text-ink" />
          <button type="submit" className="min-h-9 rounded-xl bg-tile-navy px-3 text-xs font-bold text-white">Search</button>
        </form>}>
          {accounts ? <>
            <CustomerAccounts accounts={accounts.members} />
            {(page > 1 || accounts.hasNext) && <nav aria-label="Customer pages" className="mt-4 flex flex-wrap gap-4 text-sm font-bold text-brand">
              {page > 1 && <Link href={pageLink(page - 1)}>Previous</Link>}
              <span className="text-subtle">Page {page}</span>
              {accounts.hasNext && <Link href={pageLink(page + 1)}>Next</Link>}
            </nav>}
          </> : <p className="text-sm text-subtle">Connect the backend to manage customer access and active sessions.</p>}
        </Card>
      </section>
    </>
  );
}

async function localTeam() {
  const db = await readDb();
  // Never send password hashes or session versions to the browser.
  const members = db.employees.map((e) => ({
    id: e.id, username: e.username, name: e.name, designation: e.designation, email: e.email, phone: e.phone, photo: e.photo,
    access: e.access.filter((a) => a in sections), active: e.active, lastLogin: e.lastLogin, sample: e.sample,
    open: db.tasks.filter((t) => t.assignee === e.id && t.status !== "done").length,
    done: db.tasks.filter((t) => t.assignee === e.id && t.status === "done").length,
    waiting: db.tasks.filter((t) => t.assignee === e.id && t.response === "pending").length,
    declined: db.tasks.filter((t) => t.assignee === e.id && t.response === "declined" && t.status !== "done").length,
  }));
  const leaves = db.leaves
    .map((l) => {
      const e = db.employees.find((x) => x.id === l.employeeId);
      return { ...l, name: e?.name ?? "Former member", photo: e?.photo };
    })
    .sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending") || b.createdAt.localeCompare(a.createdAt));
  return { members, leaves };
}
