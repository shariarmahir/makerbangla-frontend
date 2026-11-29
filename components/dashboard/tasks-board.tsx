"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { deleteTasks, moveTask, respondTask, saveTask } from "@/lib/admin/actions/work";
import { priorities, taskStatuses, type Task, type TaskStatus } from "@/lib/admin/types";
import { cn } from "@/lib/utils";
import { Icon } from "./icon";
import { Btn, ConfirmButton, Field, input, Modal, textarea, useAction } from "./kit";
import { Avatar, Pill, type PillTone } from "./ui";

export type Person = { id: string; name: string; photo?: string };
type Exec = ReturnType<typeof useAction>["exec"];

const taskState = {
  todo: "To do",
  doing: "In progress",
  review: "In review",
  done: "Completed",
} as const;

export const priorityTone: Record<Task["priority"], PillTone> = { low: "neutral", normal: "confirmed", important: "pending", emergency: "warn" };
const dateLabel = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const taskFilters = ["All", "Open", "In review", "Completed", "Declined"] as const;
type TaskFilter = (typeof taskFilters)[number];

function matchesFilter(task: Task, filter: TaskFilter) {
  if (filter === "All") return true;
  if (filter === "Declined") return task.response === "declined";
  if (task.response === "declined") return false;
  if (filter === "Open") return task.status === "todo" || task.status === "doing";
  return task.status === (filter === "In review" ? "review" : "done");
}

export function TasksBoard({ tasks, people, me, isAdmin, canAssign = isAdmin, today, showReview = false }: { tasks: Task[]; people: Person[]; me: string; isAdmin: boolean; canAssign?: boolean; today: string; showReview?: boolean }) {
  const { pending, exec } = useAction();
  const [edit, setEdit] = useState<Partial<Task> | null>(null);
  const [submit, setSubmit] = useState<Task | null>(null);
  const [decline, setDecline] = useState<Task | null>(null);
  const [who, setWho] = useState("all");
  const [filter, setFilter] = useState<TaskFilter>(showReview ? "In review" : "All");
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"list" | "board">("list");
  const assignees = new Map(people.map((person) => [person.id, person]));
  const counts = {
    toAnswer: tasks.filter((task) => task.response === "pending" && (isAdmin || task.assignee === me || task.createdBy === me)).length,
    due: tasks.filter((task) => matchesFilter(task, "Open") && task.due && task.due <= today).length,
    review: tasks.filter((task) => matchesFilter(task, "In review")).length,
  };
  const name = (id: string) => assignees.get(id)?.name ?? "Former team member";
  const search = query.trim().toLowerCase();
  const shown = tasks.filter((task) => (who === "all" || task.assignee === who) && matchesFilter(task, filter) &&
    (!search || [task.title, task.orderId, name(task.assignee), task.detail].some((value) => value?.toLowerCase().includes(search))))
    .sort((a, b) => Number(b.response === "pending" && b.assignee === me) - Number(a.response === "pending" && a.assignee === me)
      || Number(matchesFilter(b, "Open")) - Number(matchesFilter(a, "Open"))
      || priorities.indexOf(b.priority) - priorities.indexOf(a.priority)
      || (a.due || "9999").localeCompare(b.due || "9999")
      || b.createdAt.localeCompare(a.createdAt));

  function move(task: Task, status: TaskStatus) {
    if (status === "review" && !isAdmin) setSubmit(task);
    else void exec(() => moveTask({ id: task.id, status }));
  }

  function taskCard(task: Task, board = false) {
    const assignee = assignees.get(task.assignee);
    const waiting = task.response === "pending";
    const declined = task.response === "declined";
    const canAnswer = waiting && task.assignee === me;
    const canEdit = isAdmin || (canAssign && task.createdBy === me && task.status === "todo" && task.response !== "accepted");
    const canWork = !waiting && !declined && (isAdmin || task.assignee === me);
    const late = task.due && task.due < today && matchesFilter(task, "Open");
    const review = task.status === "review" && isAdmin;
    const hasActions = canAnswer || canEdit || isAdmin || (canWork && (task.status === "todo" || task.status === "doing"));
    return (
      <li key={task.id} className={cn("min-w-0 rounded-xl border bg-white p-4", late ? "border-sale/35" : "border-line", !board && "lg:p-5")}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 className="min-w-0 text-base font-bold break-words text-ink">{task.title}</h3>
          <span className="flex flex-wrap items-center gap-1.5">
            <Pill tone={declined ? "cancelled" : waiting ? "pending" : task.status === "done" ? "delivered" : "neutral"}>
              {declined ? "Declined" : waiting ? "Awaiting acceptance" : taskState[task.status]}
            </Pill>
            {task.priority !== "normal" && <Pill tone={priorityTone[task.priority]}><span className="capitalize">{task.priority}</span></Pill>}
          </span>
        </div>
        {task.detail && <p className="mt-2 text-sm leading-relaxed break-words whitespace-pre-wrap text-subtle">{task.detail}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-subtle">
          <span className="inline-flex items-center gap-2"><Avatar name={name(task.assignee)} photo={assignee?.photo} size={22} />{task.assignee === me ? "Assigned to you" : name(task.assignee)}</span>
          {task.createdBy !== task.assignee && <span>Assigned by {name(task.createdBy)}</span>}
          {task.due && <span className={cn("font-semibold", late ? "text-sale" : "text-ink")}>{late ? "Overdue since" : "Due"} <time dateTime={task.due}>{dateLabel.format(new Date(task.due + "T00:00:00Z"))}</time></span>}
          {task.orderId && <span className="font-semibold text-tile-navy">Order {task.orderId}</span>}
        </div>
        {(task.declineReason || task.submission) && <p className="mt-3 rounded-lg bg-soft p-3 text-sm leading-relaxed break-words whitespace-pre-wrap text-ink">
          <strong className="mr-1">{declined ? "Reason" : "Submitted work"}</strong>{declined ? task.declineReason : task.submission}
        </p>}
        {hasActions && <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
          {canAnswer && <TaskAnswer task={task} exec={exec} pending={pending} onDecline={() => setDecline(task)} />}
          {review && <>
            <Btn size="sm" tone="soft" disabled={pending} onClick={() => void exec(() => moveTask({ id: task.id, status: "doing" }), "Task returned")}>Return to work</Btn>
            <Btn size="sm" tone="accent" disabled={pending} onClick={() => void exec(() => moveTask({ id: task.id, status: "done" }), "Submission approved")}>Approve</Btn>
          </>}
          {canWork && task.status === "todo" && <Btn size="sm" tone="soft" disabled={pending} onClick={() => move(task, "doing")}>Start task</Btn>}
          {canWork && task.status === "doing" && <>
            <Btn size="sm" tone="accent" disabled={pending} onClick={() => move(task, "review")}>{isAdmin ? "Move to review" : "Submit work"}</Btn>
            <Btn size="sm" tone="ghost" disabled={pending} onClick={() => move(task, "todo")}>Move to to-do</Btn>
          </>}
          {isAdmin && task.status === "done" && <Btn size="sm" tone="soft" disabled={pending} onClick={() => move(task, "review")}>Reopen</Btn>}
          {canEdit && <Btn size="sm" tone="ghost" onClick={() => setEdit(task)}>{declined ? "Reassign" : "Edit task"}</Btn>}
          {isAdmin && <ConfirmButton size="icon" label="Delete task" onConfirm={() => void exec(() => deleteTasks({ ids: [task.id] }), "Task deleted")} className="ml-auto" />}
        </div>}
      </li>
    );
  }

  function changeFilter(next: TaskFilter) {
    setFilter(next);
    if (next === "Declined") setView("list");
  }

  return (
    <section id="assignments" aria-labelledby="assignments-title" className="min-w-0 scroll-mt-20 rounded-2xl border border-line bg-white shadow-sm">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-5 sm:px-6">
        <div>
          <h2 id="assignments-title" className="text-lg font-bold text-ink">{isAdmin ? "Team assignments" : canAssign ? "Task queue" : "My assignments"}</h2>
          {tasks.length > 0 && <p className="mt-1 text-xs text-subtle">{tasks.length} {tasks.length === 1 ? "assignment" : "assignments"} in this workspace</p>}
        </div>
        {canAssign && <Btn tone="accent" onClick={() => setEdit({ priority: "normal" })}>Assign task</Btn>}
      </header>
      {tasks.length === 0 ? (
        <div className="grid justify-items-center px-5 py-14 text-center sm:py-20">
          <div className="mb-4 grid size-14 place-items-center rounded-2xl bg-tile-sky/60 text-tile-navy"><Icon name="clipboard-check" className="size-6" /></div>
          <h3 className="text-lg font-bold text-ink">{canAssign ? "No assignments yet" : "No tasks assigned to you"}</h3>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-subtle">{canAssign ? "Use Assign task to send work to an active team member and set a deadline." : "New assignments appear here for you to accept, work on, and submit for review."}</p>
        </div>
      ) : (
        <>
          <dl className="grid grid-cols-3 divide-x divide-line border-b border-line bg-soft/70">
            {[
              { label: "Awaiting acceptance", count: counts.toAnswer },
              { label: "Due or overdue", count: counts.due },
              { label: "In review", count: counts.review },
            ].map((item) => (
              <div key={item.label} className="min-w-0">
                <dt className="px-3 pt-3 text-[11px] font-semibold text-subtle sm:px-5">{item.label}</dt>
                <dd className="px-3 pb-3 text-2xl font-bold text-ink tabular-nums sm:px-5">{item.count}</dd>
              </div>
            ))}
          </dl>
          <div className="space-y-4 p-4 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <input type="search" aria-label="Search assignments" placeholder="Search tasks, people or orders" className={cn(input, "min-w-0 flex-1 basis-full bg-white sm:max-w-sm sm:basis-auto")} value={query} onChange={(event) => setQuery(event.target.value)} />
              {canAssign && people.length > 1 && <select aria-label="Filter by assignee" className={cn(input, "w-auto max-w-full bg-white")} value={who} onChange={(event) => setWho(event.target.value)}>
                <option value="all">All assignees</option>
                {people.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
              </select>}
              {filter !== "Declined" && <div role="group" aria-label="Task layout" className="ml-auto flex gap-1 rounded-lg bg-soft p-1">
                {(["list", "board"] as const).map((layout) => <button key={layout} type="button" onClick={() => setView(layout)} aria-pressed={view === layout} className={cn("min-h-8 rounded-md px-2.5 text-xs font-bold capitalize focus-visible:outline-2 focus-visible:outline-brand", view === layout ? "bg-white text-tile-navy shadow-sm" : "text-subtle")}>{layout}</button>)}
              </div>}
            </div>
            <div role="group" aria-label="Task status" className="flex flex-wrap gap-1.5">
              {taskFilters.map((status) => <button key={status} type="button" aria-pressed={filter === status} onClick={() => changeFilter(status)} className={cn("min-h-9 rounded-lg border px-3 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-brand", filter === status ? "border-tile-navy bg-tile-navy text-white" : "border-line text-subtle hover:bg-soft")}>{status}</button>)}
              {isAdmin && filter === "Completed" && shown.length > 0 && (
                <ConfirmButton label="Clear completed" confirm={`Delete ${shown.length} shown`} className="ml-auto" onConfirm={() => void exec(() => deleteTasks({ ids: shown.map((task) => task.id) }), "Completed tasks cleared")} />
              )}
            </div>
            {shown.length === 0 ? <p className="rounded-xl border border-dashed border-line bg-soft/40 px-4 py-9 text-center text-sm text-subtle">No assignments match these filters.</p>
              : view === "list" ? <ul className="space-y-3">{shown.map((task) => taskCard(task))}</ul>
              : <div className="grid gap-3 md:grid-cols-2">
                {taskStatuses.map((status) => {
                  const lane = shown.filter((task) => task.status === status);
                  if (lane.length === 0) return null;
                  return <section key={status} aria-label={taskState[status]} className="min-w-0 rounded-xl border border-line bg-soft/60 p-2.5">
                    <div className="mb-2 flex items-center justify-between px-1 text-xs font-bold text-ink"><h3>{taskState[status]}</h3><span className="text-subtle">{lane.length}</span></div>
                    <ul className="space-y-2">{lane.map((task) => taskCard(task, true))}</ul>
                  </section>;
                })}
              </div>}
          </div>
        </>
      )}

      <Modal open={canAssign && !!edit} onOpenChange={(open) => !open && setEdit(null)} title={edit?.id ? "Edit task" : "Assign task"}>
        {canAssign && edit && <TaskForm task={edit} people={people} isAdmin={isAdmin} me={me} onDone={() => setEdit(null)} />}
      </Modal>
      <Modal open={!!decline} onOpenChange={(open) => !open && setDecline(null)} title="Decline task">
        {decline && <DeclineForm task={decline} onDone={() => setDecline(null)} />}
      </Modal>
      <Modal open={!!submit} onOpenChange={(open) => !open && setSubmit(null)} title="Submit for review">
        {submit && <form className="space-y-4" onSubmit={async (event) => {
          event.preventDefault();
          const submission = String(new FormData(event.currentTarget).get("submission") ?? "");
          if ((await exec(() => moveTask({ id: submit.id, status: "review", submission }), "Sent for review")).ok) setSubmit(null);
        }}>
          <p className="text-sm font-bold text-ink">{submit.title}</p>
          <Field label="Work completed"><textarea name="submission" required maxLength={600} className={textarea} placeholder="Summarise what you completed." /></Field>
          <div className="flex justify-end gap-2"><Btn onClick={() => setSubmit(null)}>Cancel</Btn><Btn type="submit" tone="accent" disabled={pending}>Submit work</Btn></div>
        </form>}
      </Modal>
    </section>
  );
}


/** Create or edit a task. Used by the board, Team (assign to a member) and order details (task about an order). */
export function TaskForm({ task, people, isAdmin, me, onDone }: { task: Partial<Task>; people: Person[]; isAdmin: boolean; me: string; onDone: () => void }) {
  const { pending, exec } = useAction();
  const assignees = isAdmin ? people : people.filter((person) => person.id !== "admin");
  const chosenAssignee = assignees.some((person) => person.id === task.assignee) ? task.assignee : "";
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.currentTarget));
        const r = await exec(() => saveTask({ ...f, id: task.id, orderId: task.orderId ?? "" }), task.id ? "Task updated" : f.assignee === me ? "Task created" : "Task sent — waiting for them to accept");
        if (r.ok) onDone();
      }}
    >
      <Field label="Task" className="sm:col-span-2"><input name="title" required minLength={3} maxLength={140} defaultValue={task.title} className={input} /></Field>
      <Field label="Details" className="sm:col-span-2"><textarea name="detail" maxLength={600} defaultValue={task.detail} className={textarea} /></Field>
      <Field label="Priority">
        <select name="priority" defaultValue={task.priority ?? "normal"} className={input}>
          {priorities.map((p) => <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)}</option>)}
        </select>
      </Field>
      <Field label="Due date"><input name="due" type="date" defaultValue={task.due} className={input} /></Field>
      <Field label="Assign to" className="sm:col-span-2" hint="The assignee can accept or decline the task.">
        <select name="assignee" defaultValue={chosenAssignee} required className={input}>
          <option value="" disabled>Select a team member</option>
          {assignees.map((p) => <option key={p.id} value={p.id}>{p.name}{p.id === me ? " (you)" : ""}</option>)}
        </select>
      </Field>
      {task.orderId && <p className="flex items-center gap-1.5 text-[12px] font-bold text-tile-navy sm:col-span-2"><Icon name="cart" className="size-3.5 text-brand" /> Linked to order {task.orderId}</p>}
      <div className="flex justify-end gap-2 sm:col-span-2">
        <Btn onClick={onDone}>Cancel</Btn>
        <Btn type="submit" tone="primary" disabled={pending || !assignees.length}>{task.id ? "Save task" : "Assign task"}</Btn>
      </div>
    </form>
  );
}

/** Accept / decline buttons for a newly assigned task. */
export function TaskAnswer({ task, exec, pending, onDecline, className }: { task: Task; exec: Exec; pending: boolean; onDecline: () => void; className?: string }) {
  return (
    <div className={cn("flex gap-1.5", className)}>
      <Btn size="sm" tone="danger" disabled={pending} onClick={onDecline}><X className="size-3.5" /> Decline</Btn>
      <Btn size="sm" tone="primary" className="flex-1" disabled={pending} onClick={() => exec(() => respondTask({ id: task.id, accept: true }), "Task accepted — it's in progress")}><Icon name="check" className="size-3.5" /> Accept</Btn>
    </div>
  );
}

const reasons = ["On leave that day", "Already at full workload", "Not my area — needs someone else", "Need more details first", "Can't meet the due date"];

export function DeclineForm({ task, onDone }: { task: Task; onDone: () => void }) {
  const { pending, exec } = useAction();
  const [reason, setReason] = useState("");
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const r = await exec(() => respondTask({ id: task.id, accept: false, reason }), "Declined — the owner can see your reason");
        if (r.ok) onDone();
      }}
    >
      <p className="text-[13px] font-bold text-ink">{task.title}</p>
      <div className="flex flex-wrap gap-1.5">
        {reasons.map((r) => (
          <button key={r} type="button" onClick={() => setReason(r)} className={cn("h-8 rounded-full px-3 text-[12px] font-bold", reason === r ? "bg-tile-navy text-tile-yellow" : "bg-soft text-ink hover:bg-tile-sky/60")}>{r}</button>
        ))}
      </div>
      <Field label="Reason (required)"><textarea value={reason} onChange={(e) => setReason(e.target.value)} required minLength={3} maxLength={300} className={textarea} /></Field>
      <div className="flex justify-end gap-2">
        <Btn onClick={onDone}>Back</Btn>
        <Btn type="submit" tone="danger" disabled={pending || reason.trim().length < 3}><X className="size-4" /> Decline task</Btn>
      </div>
    </form>
  );
}
