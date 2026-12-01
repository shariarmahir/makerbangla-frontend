import { Suspense } from "react";
import { Calendar, PinnedNotes } from "@/components/dashboard/calendar";
import { TasksBoard } from "@/components/dashboard/tasks-board";
import { Card } from "@/components/dashboard/ui";
import { Icon } from "@/components/dashboard/icon";
import { canAccess, requireUser } from "@/lib/admin/auth";
import { readDb } from "@/lib/admin/db";
import { teamData } from "@/lib/admin/action";
import type { Note, Task } from "@/lib/admin/types";
import { hasBackend } from "@/lib/backend";
import { dayKey, requestNow } from "@/lib/admin/metrics";
import { ownerSeat } from "@/lib/admin/super-admin";

export const metadata = { title: "Tasks & calendar" };
type TaskPerson = { id: string; name: string; photo?: string };
type PageProps = { searchParams: Promise<{ status?: string }> };
const dateLabel = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Dhaka" });

export default function TasksPage({ searchParams }: PageProps) {
  return (
    <Suspense fallback={<p role="status" className="rounded-xl border border-line bg-white px-5 py-4 text-sm text-subtle">Loading tasks and calendar…</p>}>
      <TaskWorkspace searchParams={searchParams} />
    </Suspense>
  );
}

async function TaskWorkspace({ searchParams }: PageProps) {
  const user = await requireUser();
  const now = await requestNow();
  const { status } = await searchParams;
  const today = dayKey(now);
  const isAdmin = user.role === "admin";
  const canAssign = canAccess(user, "taskAssignment");
  const [tasks, people, notes] = hasBackend() ? await Promise.all([
    teamData<Task[]>("/tasks"),
    teamData<TaskPerson[]>("/people"),
    teamData<Note[]>("/notes"),
  ]) : await localTasks(user.id, isAdmin, canAssign);
  const deadlines = tasks.flatMap(({ id, title, due, status, response }) =>
    due && response !== "declined" && (status === "todo" || status === "doing") ? [{ id, title, due }] : []);
  const heading = isAdmin ? "Team tasks & calendar" : canAssign ? "Tasks & calendar" : "My tasks & calendar";
  const description = isAdmin ? "Assign work, review submissions, and coordinate the team’s schedule."
    : canAssign ? "Manage your assignments and track the work you delegate."
    : "Manage your assignments, deadlines, and daily schedule.";

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-5 rounded-2xl border border-tile-navy bg-tile-navy p-5 text-white sm:p-7">
        <div>
          <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-tile-yellow"><Icon name="calendar-days" className="size-4" /><time dateTime={today}>{dateLabel.format(now)}</time></p>
          <h1 className="text-2xl leading-tight font-bold tracking-tight sm:text-4xl">{heading}</h1>
          <p className="mt-2 text-sm leading-relaxed text-white/80">{description}</p>
        </div>
        <a href="#schedule" className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/35 px-3.5 text-sm font-semibold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tile-yellow">
          Open schedule <Icon name="arrow-right" className="size-4" />
        </a>
      </header>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(22rem,0.57fr)]">
        <TasksBoard key={status === "review" ? "review" : "all"} tasks={tasks} people={people} me={user.id} isAdmin={isAdmin} canAssign={canAssign} today={today} showReview={status === "review"} />
        <aside id="schedule" aria-label="Schedule" tabIndex={-1} className="min-w-0 scroll-mt-20 space-y-4">
          <Card title="Schedule" className="rounded-2xl shadow-sm">
            <Calendar notes={notes} today={today} owner={user.id} team={isAdmin ? people : undefined} deadlines={deadlines} compact />
          </Card>
          {notes.some((note) => note.pinned) && <Card title="Pinned notes" className="rounded-2xl shadow-sm"><PinnedNotes notes={notes} /></Card>}
        </aside>
      </div>
    </div>
  );
}

async function localTasks(userId: string, isAdmin: boolean, canAssign: boolean): Promise<[Task[], TaskPerson[], Note[]]> {
  const db = await readDb();
  const visibleTasks = isAdmin ? db.tasks : db.tasks.filter((task) => task.assignee === userId || (canAssign && task.createdBy === userId));
  const visibleAuthors = new Set(visibleTasks.map((task) => task.createdBy));
  return [
    visibleTasks,
    [ownerSeat(db), ...db.employees.filter((person) => person.active && (canAssign || person.id === userId || visibleAuthors.has(person.id))).map(({ id, name, photo }) => ({ id, name, photo }))],
    db.notes.filter((note) => note.owner === userId || (note.owner === "admin" && (note.audience === "team" || note.audience === userId))),
  ];
}
