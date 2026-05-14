"use client";

import { useEffect, useMemo, useState } from "react";
import type { AppCalendarEvent, AppTask } from "@/lib/types";
import { USER_TIMEZONE } from "@/lib/userContext";
import { eventDateTimeToIso } from "@/lib/calendarUtils";

function nextEvent(events: AppCalendarEvent[], now: Date) {
  const sorted = [...events]
    .map((e) => ({ e, start: eventDateTimeToIso(e.start ?? undefined) }))
    .filter((x) => x.start)
    .sort((a, b) => new Date(a.start!).getTime() - new Date(b.start!).getTime());
  return sorted.find((x) => new Date(x.start!).getTime() >= now.getTime()) ?? null;
}

function formatCountdown(ms: number) {
  if (ms <= 0) return "עכשיו";
  const m = Math.floor(ms / 60000);
  const h = Math.floor(m / 60);
  const min = m % 60;
  if (h > 48) return `${Math.floor(h / 24)} ימים`;
  if (h > 0) return `${h}ש ${min}דק`;
  return `${min} דק׳`;
}

export function TodayView({
  displayName,
  events,
  tasks,
  eventsError,
  calendarConnected,
}: {
  displayName: string;
  events: AppCalendarEvent[];
  tasks: AppTask[];
  eventsError: string | null;
  calendarConnected: boolean;
}) {
  const [tick, setTick] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setTick(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const greeting = useMemo(() => {
    const h = parseInt(
      tick.toLocaleString("en-GB", { timeZone: USER_TIMEZONE, hour: "2-digit", hour12: false }),
      10
    );
    if (h >= 5 && h < 12) return "בוקר טוב";
    if (h >= 12 && h < 17) return "צהריים טובים";
    if (h >= 17 && h < 21) return "ערב טוב";
    return "לילה טוב";
  }, [tick]);

  const open = tasks.filter((t) => !t.completed);
  const urgent = open.filter((t) => t.urgent || (t.dueAt && new Date(t.dueAt) < tick));
  const overdue = open.filter((t) => t.dueAt && new Date(t.dueAt) < tick);

  const nxt = useMemo(() => nextEvent(events, tick), [events, tick]);
  const countdownMs = nxt?.start ? new Date(nxt.start).getTime() - tick.getTime() : null;

  return (
    <section className="space-y-4 animate-fade-in">
      <div className="rounded-3xl border border-zinc-800/80 bg-surface/90 p-4 shadow-[0_0_0_1px_rgba(124,111,255,0.06)]">
        <p className="text-sm text-zinc-400">{greeting}, {displayName}</p>
        <p className="mt-1 font-mono text-3xl font-semibold tracking-tight text-white">
          {tick.toLocaleTimeString("he-IL", {
            timeZone: USER_TIMEZONE,
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })}
        </p>
        <p className="mt-1 text-xs text-zinc-500">
          {tick.toLocaleDateString("he-IL", {
            timeZone: USER_TIMEZONE,
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
        </p>
      </div>

      <div className="rounded-3xl border border-zinc-800/80 bg-surface/90 p-4">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">האירוע הבא</h2>
          {!calendarConnected && (
            <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] text-zinc-400">לא מחובר</span>
          )}
        </div>
        {eventsError && <p className="text-xs text-red-400">{eventsError}</p>}
        {!eventsError && nxt && (
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-base font-medium text-zinc-100">{nxt.e.summary}</p>
              <p className="mt-1 text-xs text-zinc-500">
                {new Date(nxt.start!).toLocaleString("he-IL", {
                  timeZone: USER_TIMEZONE,
                  weekday: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
            {countdownMs != null && (
              <div className="shrink-0 rounded-2xl border border-accent/30 bg-accent/10 px-3 py-2 text-center">
                <p className="text-[10px] uppercase tracking-wide text-accent">ספירה לאחור</p>
                <p className="text-sm font-semibold text-white">{formatCountdown(countdownMs)}</p>
              </div>
            )}
          </div>
        )}
        {!eventsError && !nxt && (
          <p className="text-sm text-zinc-500">{calendarConnected ? "אין אירועים קרובים" : "חבר את Google Calendar כדי לראות אירועים"}</p>
        )}
      </div>

      <div className="rounded-3xl border border-zinc-800/80 bg-surface/90 p-4">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">משימות דחופות</h2>
          <span className="text-[11px] text-zinc-500">{open.length} פתוחות</span>
        </div>
        {urgent.length === 0 ? (
          <p className="text-sm text-zinc-500">אין משימות דחופות כרגע</p>
        ) : (
          <ul className="space-y-2">
            {urgent.slice(0, 5).map((t) => (
              <li
                key={t.id}
                className="flex items-center justify-between gap-2 rounded-2xl border border-zinc-800/60 bg-bg/40 px-3 py-2"
              >
                <span className="text-sm text-zinc-200">{t.title}</span>
                <div className="flex items-center gap-1">
                  {t.dueAt && new Date(t.dueAt) < tick && (
                    <span className="rounded-full bg-red-500/20 px-2 py-0.5 text-[10px] text-red-300">באיחור</span>
                  )}
                  {t.urgent && (
                    <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] text-amber-200">דחוף</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        {overdue.length > 0 && (
          <p className="mt-2 text-[11px] text-red-300/90">{overdue.length} משימות באיחור</p>
        )}
      </div>
    </section>
  );
}
