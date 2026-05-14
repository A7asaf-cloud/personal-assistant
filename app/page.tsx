"use client";

import { useSession, signIn, signOut } from "next-auth/react";
import type { AppCalendarEvent, AppTask, ChatMessage } from "@/lib/types";
import { USER_TIMEZONE } from "@/lib/userContext";
import { TodayView } from "@/components/TodayView";
import { CalendarView } from "@/components/CalendarView";
import { TasksView } from "@/components/TasksView";
import { ChatView } from "@/components/ChatView";
import { NavBar, type AppTab } from "@/components/NavBar";
import { useCallback, useEffect, useMemo, useState } from "react";
import { buildAssistantContext } from "@/lib/buildContext";

const TASKS_KEY = "pa-tasks-v1";

function loadTasks(): AppTask[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(TASKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as AppTask[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function HomePage() {
  const { data: session, status } = useSession();
  const [tab, setTab] = useState<AppTab>("today");
  const [tasks, setTasks] = useState<AppTask[]>([]);
  const [events, setEvents] = useState<AppCalendarEvent[]>([]);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  useEffect(() => {
    setTasks(loadTasks());
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
    } catch {
      /* ignore */
    }
  }, [tasks]);

  const refreshEvents = useCallback(async () => {
    if (!session?.accessToken) {
      setEvents([]);
      return;
    }
    setEventsError(null);
    const timeMin = new Date(Date.now() - 14 * 86400000).toISOString();
    const timeMax = new Date(Date.now() + 120 * 86400000).toISOString();
    try {
      const res = await fetch(`/api/calendar?timeMin=${encodeURIComponent(timeMin)}&timeMax=${encodeURIComponent(timeMax)}`);
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error ?? res.statusText);
      }
      const data = await res.json();
      setEvents(data.events ?? []);
    } catch (e) {
      setEventsError(e instanceof Error ? e.message : "שגיאת יומן");
      setEvents([]);
    }
  }, [session?.accessToken]);

  useEffect(() => {
    void refreshEvents();
  }, [refreshEvents]);

  const contextString = useMemo(() => {
    const n = new Date();
    return buildAssistantContext({
      now: n,
      events,
      tasks,
      displayName: session?.user?.name,
    });
  }, [events, tasks, session?.user?.name]);

  const onCalendarChanged = useCallback(() => {
    void refreshEvents();
  }, [refreshEvents]);

  const displayName = session?.user?.name?.trim() || "Asaf";

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-app flex-col px-3 pb-24 pt-4">
      <header className="mb-4 flex items-center justify-between gap-2 animate-fade-in">
        <div className="flex items-center gap-2">
          <span className="glow-dot" aria-hidden />
          <div>
            <p className="text-xs text-zinc-400">עוזר אישי</p>
            <h1 className="text-lg font-semibold text-white">שלום, {displayName}</h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {status === "authenticated" ? (
            <button
              type="button"
              onClick={() => signOut()}
              className="rounded-xl border border-zinc-700 bg-surface px-3 py-1.5 text-xs text-zinc-200 transition hover:border-accent/50 hover:text-white"
            >
              התנתק
            </button>
          ) : (
            <button
              type="button"
              onClick={() => signIn("google")}
              className="rounded-xl bg-accent px-3 py-1.5 text-xs font-medium text-white shadow-glow transition hover:opacity-95"
            >
              התחבר לגוגל
            </button>
          )}
        </div>
      </header>

      <p className="mb-3 text-center text-[11px] text-zinc-500">
        אזור זמן: {USER_TIMEZONE}
        {session?.error ? ` · ${session.error}` : ""}
      </p>

      <main className="flex-1">
        {tab === "today" && (
          <TodayView
            displayName={displayName}
            events={events}
            tasks={tasks}
            eventsError={eventsError}
            isSignedIn={status === "authenticated"}
          />
        )}
        {tab === "calendar" && (
          <CalendarView
            events={events}
            isSignedIn={status === "authenticated"}
            eventsError={eventsError}
            onRefresh={refreshEvents}
          />
        )}
        {tab === "tasks" && <TasksView tasks={tasks} onChange={setTasks} />}
        {tab === "chat" && (
          <ChatView
            displayName={displayName}
            messages={chatMessages}
            onMessagesChange={setChatMessages}
            context={contextString}
            onAfterCalendarTool={onCalendarChanged}
          />
        )}
      </main>

      <NavBar active={tab} onChange={setTab} />
    </div>
  );
}
