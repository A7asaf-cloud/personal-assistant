"use client";

import { useMemo, useState } from "react";
import type { AppTask } from "@/lib/types";

function uid() {
  return crypto.randomUUID();
}

function sortTasks(list: AppTask[]) {
  return [...list].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    if (a.urgent !== b.urgent) return a.urgent ? -1 : 1;
    const ad = a.dueAt ? new Date(a.dueAt).getTime() : Infinity;
    const bd = b.dueAt ? new Date(b.dueAt).getTime() : Infinity;
    return ad - bd;
  });
}

export function TasksView({
  tasks,
  onChange,
}: {
  tasks: AppTask[];
  onChange: (t: AppTask[]) => void;
}) {
  const [title, setTitle] = useState("");
  const [urgent, setUrgent] = useState(false);
  const [due, setDue] = useState("");

  const sorted = useMemo(() => sortTasks(tasks), [tasks]);

  const add = () => {
    const t = title.trim();
    if (!t) return;
    onChange([
      ...tasks,
      {
        id: uid(),
        title: t,
        urgent,
        dueAt: due ? new Date(due).toISOString() : null,
        completed: false,
        createdAt: new Date().toISOString(),
      },
    ]);
    setTitle("");
    setUrgent(false);
    setDue("");
  };

  const toggle = (id: string) => {
    onChange(tasks.map((x) => (x.id === id ? { ...x, completed: !x.completed } : x)));
  };

  const remove = (id: string) => {
    onChange(tasks.filter((x) => x.id !== id));
  };

  const now = new Date();

  return (
    <section className="space-y-4 animate-fade-in">
      <div className="rounded-3xl border border-zinc-800/80 bg-surface/90 p-4">
        <h2 className="text-sm font-semibold text-white">משימה חדשה</h2>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="מה צריך לזכור?"
          className="mt-2 w-full rounded-2xl border border-zinc-800 bg-bg/60 px-3 py-2 text-sm text-white outline-none ring-0 placeholder:text-zinc-600 focus:border-accent/50"
        />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-xs text-zinc-300">
            <input
              type="checkbox"
              checked={urgent}
              onChange={(e) => setUrgent(e.target.checked)}
              className="accent-accent"
            />
            דחוף
          </label>
          <input
            type="datetime-local"
            value={due}
            onChange={(e) => setDue(e.target.value)}
            className="flex-1 min-w-[160px] rounded-2xl border border-zinc-800 bg-bg/60 px-2 py-1 text-xs text-zinc-200 outline-none focus:border-accent/50"
          />
        </div>
        <button
          type="button"
          onClick={add}
          className="mt-3 w-full rounded-2xl bg-accent py-2 text-sm font-medium text-white shadow-glow transition hover:opacity-95"
        >
          הוסף
        </button>
      </div>

      <div className="rounded-3xl border border-zinc-800/80 bg-surface/90 p-3">
        <div className="mb-2 flex items-center justify-between px-1">
          <h2 className="text-sm font-semibold text-white">המשימות שלי</h2>
          <span className="text-[11px] text-zinc-500">{tasks.filter((t) => !t.completed).length} פתוחות</span>
        </div>
        <ul className="space-y-2">
          {sorted.map((t) => {
            const overdue = t.dueAt && !t.completed && new Date(t.dueAt) < now;
            return (
              <li
                key={t.id}
                className={`flex items-start gap-2 rounded-2xl border px-3 py-2 ${
                  t.completed ? "border-zinc-900/40 bg-zinc-900/20 opacity-60" : "border-zinc-800/60 bg-bg/40"
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggle(t.id)}
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-[10px] ${
                    t.completed
                      ? "border-emerald-500/60 bg-emerald-500/25 text-emerald-200"
                      : "border-zinc-600"
                  }`}
                  aria-label="סמן כבוצע"
                >
                  {t.completed ? "✓" : ""}
                </button>
                <div className="min-w-0 flex-1">
                  <p className={`text-sm ${t.completed ? "line-through text-zinc-500" : "text-zinc-100"}`}>
                    {t.title}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {t.urgent && !t.completed && (
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] text-amber-200">
                        דחוף
                      </span>
                    )}
                    {overdue && (
                      <span className="rounded-full bg-red-500/20 px-2 py-0.5 text-[10px] text-red-200">
                        באיחור
                      </span>
                    )}
                    {t.dueAt && (
                      <span className="text-[10px] text-zinc-500">
                        {new Date(t.dueAt).toLocaleString("he-IL", {
                          day: "2-digit",
                          month: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => remove(t.id)}
                  className="shrink-0 text-[11px] text-zinc-500 hover:text-red-300"
                >
                  מחק
                </button>
              </li>
            );
          })}
          {tasks.length === 0 && <li className="px-2 py-6 text-center text-sm text-zinc-500">אין משימות</li>}
        </ul>
      </div>
    </section>
  );
}
