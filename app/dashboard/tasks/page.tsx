import { Calendar, PinnedNotes, TodayAgenda } from "@/components/dashboard/calendar";
import { TasksBoard } from "@/components/dashboard/tasks-board";
import { Card, Kpi, PageHeader } from "@/components/dashboard/ui";
import { canAccess, requireUser } from "@/lib/admin/auth";
import { readDb } from "@/lib/admin/db";
import { teamData } from "@/lib/admin/action";
import type { Note, Task } from "@/lib/admin/types";
import { hasBackend } from "@/lib/backend";
import { dayKey, requestNow } from "@/lib/admin/metrics";

export const metadata = { title: "Tasks & calendar" };
type TaskPerson = { id: string; name: string; photo?: string };

export default async function TasksPage() {
  const user = await requireUser();
  const today = dayKey(await requestNow());
  const isAdmin = user.role === "admin";
  const canAssign = canAccess(user, "taskAssignment");
  const [tasks, people, notes] = hasBackend() ? await Promise.all([
    teamData<Task[]>("/tasks"),
    teamData<TaskPerson[]>("/people"),
    teamData<Note[]>("/notes"),
  ]) : await localTasks(user.id, isAdmin, canAssign);
  const open = tasks.filter((t) => t.status !== "done");

  return (
    <>
      <PageHeader title={canAssign ? "Tasks & calendar" : "My tasks & calendar"} />
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <Kpi icon="clipboard-check" label="Open tasks" value={String(open.length)} tone="blue" />
          <Kpi icon="alarm-clock" label="Due today" value={String(open.filter((t) => t.due === today).length)} tone="yellow" foot={`${open.filter((t) => t.due && t.due < today).length} overdue`} />
          <Kpi icon="flame" label="Emergency" value={String(open.filter((t) => t.priority === "emergency").length)} tone="coral" foot={`${open.filter((t) => t.priority === "important").length} important`} />
          <Kpi icon="circle-check" label="Waiting for review" value={String(tasks.filter((t) => t.status === "review").length)} tone="navy" />
        </div>
        <Card title="Today's agenda"><TodayAgenda notes={notes} today={today} /></Card>
        <TasksBoard tasks={tasks} people={people} me={user.id} isAdmin={isAdmin} canAssign={canAssign} today={today} />
        <div className="grid gap-4 xl:grid-cols-[1fr_1.4fr]">
          <Card title="Calendar"><Calendar notes={notes} today={today} owner={user.id} team={isAdmin ? people : undefined} /></Card>
          <Card title="Pinned & emergency notes"><PinnedNotes notes={notes} /></Card>
        </div>
      </div>
    </>
  );
}

async function localTasks(userId: string, isAdmin: boolean, canAssign: boolean): Promise<[Task[], TaskPerson[], Note[]]> {
  const db = await readDb();
  const visibleTasks = isAdmin ? db.tasks : db.tasks.filter((task) => task.assignee === userId || (canAssign && task.createdBy === userId));
  const visibleAuthors = new Set(visibleTasks.map((task) => task.createdBy));
  return [
    visibleTasks,
    [{ id: "admin", name: db.profile.name, photo: db.profile.photo }, ...db.employees.filter((person) => person.active && (canAssign || person.id === userId || visibleAuthors.has(person.id))).map(({ id, name, photo }) => ({ id, name, photo }))],
    db.notes.filter((note) => note.owner === userId || (note.owner === "admin" && (note.audience === "team" || note.audience === userId))),
  ];
}
