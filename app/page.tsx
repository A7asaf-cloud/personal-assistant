"use client";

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

type CalendarStatus = { connected: boolean; email?: string };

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
  const [tab, setTab] = useState<AppTab>("today");
  const [tasks, setTasks] = useState<AppTask[]>([]);
  const [events, setEvents] = useState<AppCalendarEvent[]>([]);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [calendarStatus, setCalendarStatus] = useState<CalendarStatus>({ connected: false });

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

  const refreshCalendarStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/google/status");
      const data = (await res.json()) as CalendarStatus;
      setCalendarStatus(data);
    } catch {
      setCalendarStatus({ connected: false });
    }
  }, []);

  useEffect(() => {
    void refreshCalendarStatus();
  }, [refreshCalendarStatus]);

  const refreshEvents = useCallback(async () => {
    if (!calendarStatus.connected) {
      setEvents([]);
      return;
    }
    setEventsError(null);
    try {
      const res = await fetch("/api/calendar");
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error((j as { error?: string }).error ?? res.statusText);
      }
      const data = await res.json();
      setEvents(data.events ?? []);
    } catch (e) {
      setEventsError(e instanceof Error ? e.message : "שגיאת יומן");
      setEvents([]);
    }
  }, [calendarStatus.connected]);

  useEffect(() => {
    void refreshEvents();
  }, [refreshEvents]);

  const contextString = useMemo(() => {
    const n = new Date();
    return buildAssistantContext({
      now: n,
      events,
      tasks,
      displayName: calendarStatus.email ?? "Asaf",
    });
  }, [events, tasks, calendarStatus.email]);

  const onCalendarChanged = useCallback(() => {
    void refreshEvents();
    void refreshCalendarStatus();
  }, [refreshEvents, refreshCalendarStatus]);

  const displayName = calendarStatus.email?.split("@")[0]?.trim() || "Asaf";

  const disconnectCalendar = async () => {
    await fetch("/api/auth/google/disconnect", { method: "POST" });
    await refreshCalendarStatus();
    setEvents([]);
  };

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
          {calendarStatus.connected ? (
            <button
              type="button"
              onClick={() => void disconnectCalendar()}
              className="rounded-xl border border-zinc-700 bg-surface px-3 py-1.5 text-xs text-zinc-200 transition hover:border-accent/50 hover:text-white"
            >
              נתק יומן
            </button>
          ) : (
            <a
              href="/api/auth/google"
              className="rounded-xl bg-accent px-3 py-1.5 text-xs font-medium text-white shadow-glow transition hover:opacity-95"
            >
              חבר Google Calendar
            </a>
          )}
        </div>
      </header>

      <p className="mb-3 text-center text-[11px] text-zinc-500">
        אזור זמן: {USER_TIMEZONE}
        {calendarStatus.connected ? " · יומן מחובר" : " · יומן לא מחובר"}
      </p>

      <main className="flex-1">
        {tab === "today" && (
          <TodayView
            displayName={displayName}
            events={events}
            tasks={tasks}
            eventsError={eventsError}
            calendarConnected={calendarStatus.connected}
          />
        )}
        {tab === "calendar" && (
          <CalendarView
            events={events}
            calendarConnected={calendarStatus.connected}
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
            onAfterCalendarChange={onCalendarChanged}
          />
        )}
      </main>

      <NavBar active={tab} onChange={setTab} />
    </div>
  );
}
