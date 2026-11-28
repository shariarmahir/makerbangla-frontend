"use server";

import { hasBackend } from "@/lib/backend";

import { z } from "zod";
import { day, idOf, run, str, UserError, teamMutation, teamRequest } from "../action";
import { assertUser, canAccess } from "../auth";
import { log, mutate, readDb, uid } from "../db";
import { noteColors, noteKinds, priorities, taskStatuses, type Message, type Task } from "../types";

/** Assignees can work on their own tasks. The owner can review any task. */
const own = (task: Task, user: { id: string; role: string }) => user.role === "admin" || task.assignee === user.id;

const taskSchema = z.object({
  id: idOf.optional(),
  title: str(140, 3, "Task"),
  detail: str(600).optional(),
  priority: z.enum(priorities),
  assignee: idOf,
  due: z.union([z.literal(""), z.iso.date({ error: "Pick a valid due date." })]).optional(),
  orderId: z.union([z.literal(""), idOf]).optional(),
});

export async function saveTask(input: unknown) {
  if (hasBackend()) return teamMutation<string>("/tasks", input);
  return run("taskAssignment", taskSchema, input, (d, user) =>
    mutate((db) => {
      const assignee = d.assignee;
      if (assignee === "admin" && user.role !== "admin") throw new UserError("Only the owner can assign work to the owner.");
      if (assignee !== "admin" && !db.employees.some((e) => e.id === assignee && e.active)) throw new UserError("Pick who the task is for.");
      if (d.orderId && !canAccess(user, "orders")) throw new UserError("You do not have access to orders.");
      const orderId = d.orderId || undefined;
      if (orderId && !db.orders.some((o) => o.id === orderId)) throw new UserError("That order no longer exists.");
      // A task given to someone else waits for them to accept it.
      const response = assignee === user.id ? undefined : ("pending" as const);
      const existing = db.tasks.find((t) => t.id === d.id);
      if (existing) {
        if (user.role !== "admin" && (existing.createdBy !== user.id || existing.status !== "todo" || existing.response === "accepted")) {
          throw new UserError("Only the owner can edit this task.");
        }
        const restartHandoff = existing.assignee !== assignee || existing.response === "declined";
        Object.assign(existing, { title: d.title, detail: d.detail || undefined, priority: d.priority, assignee, due: d.due || undefined, orderId });
        if (restartHandoff) Object.assign(existing, { response, declineReason: undefined, status: "todo", submission: undefined });
      } else {
        if (d.id) throw new UserError("That task no longer exists.");
        db.tasks.unshift({ id: uid("t"), createdAt: new Date().toISOString(), createdBy: user.id, title: d.title, detail: d.detail || undefined, priority: d.priority, status: "todo", assignee, due: d.due || undefined, ...(response ? { response } : {}), ...(orderId ? { orderId } : {}) });
      }
      log(db, user.name, `${existing ? "updated" : "created"} task “${d.title}”`);
      return null;
    }),
  );
}

export async function moveTask(input: { id: string; status: string; submission?: string }) {
  if (hasBackend()) return teamMutation<null>(`/tasks/${encodeURIComponent(input.id)}/move`, input);
  return run(null, z.object({ id: idOf, status: z.enum(taskStatuses), submission: str(600).optional() }), input, ({ id, status, submission }, user) =>
    mutate((db) => {
      const t = db.tasks.find((x) => x.id === id);
      if (!t || !own(t, user)) throw new UserError("You can only update your own tasks.");
      if (user.role !== "admin") {
        if (t.response === "pending") throw new UserError("Accept the task first.");
        if (t.response === "declined") throw new UserError("You declined this task.");
        if (status === "done") throw new UserError("Submit it for review so the owner can approve it.");
        if (t.status === "done" || t.status === "review") throw new UserError("The owner must reopen this task to make changes.");
        if (status === "review" && t.status !== "doing") throw new UserError("Start the task before submitting it for review.");
        if (status === "review" && !submission) throw new UserError("Describe the work before submitting it for review.");
      }
      t.status = status;
      if (status === "review" && submission) t.submission = submission;
      if (status === "doing" || status === "todo") delete t.submission;
      log(db, user.name, `moved “${t.title}” to ${status}`);
      return null;
    }),
  );
}

/** The person a task was given to accepts it, or declines it with a reason the super admin sees. */
export async function respondTask(input: { id: string; accept: boolean; reason?: string }) {
  if (hasBackend()) return teamMutation<null>(`/tasks/${encodeURIComponent(input.id)}/respond`, input);
  return run(null, z.object({ id: idOf, accept: z.boolean(), reason: str(300).optional() }), input, ({ id, accept, reason }, user) =>
    mutate((db) => {
      const t = db.tasks.find((x) => x.id === id);
      if (!t || t.assignee !== user.id) throw new UserError("This task isn't assigned to you.");
      if (t.response !== "pending") throw new UserError("You already answered this task.");
      if (!accept && (!reason || reason.length < 3)) throw new UserError("Tell the team why you can't take it.");
      t.response = accept ? "accepted" : "declined";
      t.declineReason = accept ? undefined : reason;
      if (accept && t.status === "todo") t.status = "doing";
      log(db, user.name, `${accept ? "accepted" : "declined"} task “${t.title}”${accept ? "" : ` — ${reason}`}`);
      return null;
    }),
  );
}

export async function deleteTasks(input: { ids: string[] }) {
  if (hasBackend()) return teamMutation<null>("/tasks/delete", input);
  return run("admin", z.object({ ids: z.array(idOf).min(1).max(1000) }), input, ({ ids }, user) =>
    mutate((db) => {
      const before = db.tasks.length;
      db.tasks = db.tasks.filter((t) => !ids.includes(t.id));
      log(db, user.name, `deleted ${before - db.tasks.length} task(s)`);
      return null;
    }),
  );
}

// ——— Calendar notes ———
export async function saveNote(input: unknown) {
  if (hasBackend()) return teamMutation<string>("/notes", input);
  return run(null, z.object({
    id: idOf.optional(), date: day, time: z.union([z.literal(""), z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/)]).optional(),
    title: str(120, 2, "Title"), color: z.enum(noteColors), pinned: z.boolean(), kind: z.enum(noteKinds).default("note"),
    audience: z.union([z.literal(""), idOf]).optional(),
    daily: z.boolean().default(false),
  }), input, (d, user) =>
    mutate((db) => {
      if (d.audience && user.role !== "admin") throw new UserError("Only the owner can schedule shared events.");
      if (d.audience && d.audience !== "team" && !db.employees.some((e) => e.id === d.audience && e.active)) throw new UserError("Choose an active team member.");
      const n = db.notes.find((x) => x.id === d.id && x.owner === user.id);
      if (d.id && !n) throw new UserError("That calendar entry no longer exists.");
      const note = { ...d, daily: d.kind === "reminder" && d.daily, audience: d.audience || undefined, time: d.time || undefined, id: n?.id ?? uid("n"), owner: user.id };
      if (n) Object.assign(n, note);
      else db.notes.push(note);
      return null;
    }),
  );
}

export async function toggleNotePin(input: { id: string }) {
  if (hasBackend()) return teamMutation<null>(`/notes/${encodeURIComponent(input.id)}/pin`);
  return run(null, z.object({ id: idOf }), input, ({ id }, user) =>
    mutate((db) => {
      const n = db.notes.find((x) => x.id === id && x.owner === user.id);
      if (n) n.pinned = !n.pinned;
      return null;
    }),
  );
}

export async function deleteNote(input: { id: string }) {
  if (hasBackend()) return teamMutation<null>(`/notes/${encodeURIComponent(input.id)}`, undefined, "DELETE");
  return run(null, z.object({ id: idOf }), input, ({ id }, user) =>
    mutate((db) => {
      db.notes = db.notes.filter((n) => !(n.id === id && n.owner === user.id));
      return null;
    }),
  );
}

// ——— Team chat ———
/** Polled by the chat popup. Returns messages newer than `since` (ISO). */
export async function getMessages(since?: string): Promise<Message[] | null> {
  if (hasBackend()) {
    const result = await teamRequest<Message[]>(`/chat?since=${encodeURIComponent(typeof since === "string" ? since.slice(0, 40) : "")}`);
    return result.ok ? result.data : null;
  }
  await assertUser("chat");
  const db = await readDb();
  const s = typeof since === "string" && since.length < 40 ? since : "";
  return db.messages.filter((m) => m.at > s).slice(-80);
}

export async function sendMessage(input: { text: string }) {
  if (hasBackend()) return teamMutation<Message>("/chat", input);
  return run("chat", z.object({ text: str(600, 1, "Message") }), input, ({ text }, user) =>
    mutate((db) => {
      const m: Message = { id: uid("m"), from: user.id, name: user.name, text, at: new Date().toISOString() };
      db.messages.push(m);
      if (db.messages.length > 400) db.messages.splice(0, db.messages.length - 400);
      return m;
    }),
  );
}
