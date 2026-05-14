"use client";

import { useMemo, useState } from "react";
import type { AppCalendarEvent } from "@/lib/types";
import { USER_TIMEZONE } from "@/lib/userContext";
import { eventDateTimeToIso } from "@/lib/calendarUtils";

function jerusalemParts(d: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: USER_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(d);
  const y = Number(parts.find((p) => p.type === "year")?.value);
  const m = Number(parts.find((p) => p.type === "month")?.value);
  const day = Number(parts.find((p) => p.type === "day")?.value);
  return { y, m, day };
}

function listJerusalemDaysInMonth(year: number, month: number) {
  const out: Date[] = [];
  for (let d = 1; d <= 31; d++) {
    const inst = new Date(Date.UTC(year, month - 1, d, 12, 0, 0));
    const p = jerusalemParts(inst);
    if (p.y === year && p.m === month) out.push(inst);
  }
  return out;
}

function weekdayIndexJerusalem(d: Date) {
  const w = d.toLocaleString("en-US", { timeZone: USER_TIMEZONE, weekday: "short" });
  const map: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return map[w] ?? 0;
}

function monthLabel(year: number, month: number) {
  const inst = new Date(Date.UTC(year, month - 1, 15, 12, 0, 0));
  return inst.toLocaleString("he-IL", { timeZone: USER_TIMEZONE, month: "long", year: "numeric" });
}

function dayKeyFromDate(d: Date) {
  return d.toLocaleDateString("en-CA", { timeZone: USER_TIMEZONE });
}

export function CalendarView({
  events,
  calendarConnected,
  eventsError,
  onRefresh,
}: {
  events: AppCalendarEvent[];
  calendarConnected: boolean;
  eventsError: string | null;
  onRefresh: () => void;
}) {
  const today = useMemo(() => new Date(), []);
  const startParts = jerusalemParts(today);
  const [cursor, setCursor] = useState({ y: startParts.y, m: startParts.m });

  const daysInMonth = listJerusalemDaysInMonth(cursor.y, cursor.m);
  const first = daysInMonth[0];
  const padStart = first ? weekdayIndexJerusalem(first) : 0;

  const cells: ({ kind: "empty" } | { kind: "day"; d: Date; key: string })[] = [];
  for (let i = 0; i < padStart; i++) cells.push({ kind: "empty" });
  for (const d of daysInMonth) {
    cells.push({ kind: "day", d, key: dayKeyFromDate(d) });
  }
  while (cells.length % 7 !== 0) cells.push({ kind: "empty" });
  while (cells.length < 42) cells.push({ kind: "empty" });

  const eventsByDay = useMemo(() => {
    const map = new Map<string, AppCalendarEvent[]>();
    for (const e of events) {
      const iso = eventDateTimeToIso(e.start ?? undefined);
      if (!iso) continue;
      const k = new Date(iso).toLocaleDateString("en-CA", { timeZone: USER_TIMEZONE });
      const arr = map.get(k) ?? [];
      arr.push(e);
      map.set(k, arr);
    }
    return map;
  }, [events]);

  const [selectedKey, setSelectedKey] = useState<string | null>(() => dayKeyFromDate(today));

  const selectedEvents = selectedKey ? eventsByDay.get(selectedKey) ?? [] : [];

  const shiftMonth = (delta: number) => {
    setCursor((c) => {
      let y = c.y;
      let m = c.m + delta;
      while (m > 12) {
        m -= 12;
        y += 1;
      }
      while (m < 1) {
        m += 12;
        y -= 1;
      }
      return { y, m };
    });
  };

  return (
    <section className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between rounded-3xl border border-zinc-800/80 bg-surface/90 px-3 py-2">
        <button
          type="button"
          className="rounded-2xl px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-800/60"
          onClick={() => shiftMonth(-1)}
        >
          →
        </button>
        <div className="text-center">
          <p className="text-sm font-semibold text-white">{monthLabel(cursor.y, cursor.m)}</p>
          <button
            type="button"
            onClick={() => onRefresh()}
            className="mt-1 text-[11px] text-accent hover:underline"
          >
            רענן מגוגל
          </button>
        </div>
        <button
          type="button"
          className="rounded-2xl px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-800/60"
          onClick={() => shiftMonth(1)}
        >
          ←
        </button>
      </div>

      {!calendarConnected && (
        <p className="rounded-2xl border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-center text-xs text-amber-200">
          התחבר לגוגל כדי לסנכרן אירועים
        </p>
      )}
      {eventsError && <p className="text-center text-xs text-red-400">{eventsError}</p>}

      <div className="rounded-3xl border border-zinc-800/80 bg-surface/90 p-3">
        <div className="mb-2 grid grid-cols-7 gap-1 text-center text-[10px] text-zinc-500">
          {["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"].map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((cell, idx) => {
            if (cell.kind === "empty") {
              return <div key={`e-${idx}`} className="aspect-square rounded-xl bg-transparent" />;
            }
            const k = cell.key;
            const list = eventsByDay.get(k) ?? [];
            const isToday = k === dayKeyFromDate(today);
            const isSel = k === selectedKey;
            return (
              <button
                key={k}
                type="button"
                onClick={() => setSelectedKey(k)}
                className={`relative flex aspect-square flex-col items-center justify-start rounded-xl border text-xs transition ${
                  isSel
                    ? "border-accent/60 bg-accent/10 text-white shadow-glow-sm"
                    : "border-zinc-800/60 bg-bg/40 text-zinc-200 hover:border-zinc-600"
                } ${isToday ? "ring-1 ring-accent/40" : ""}`}
              >
                <span className="mt-1 font-medium">
                  {new Date(cell.d).toLocaleString("he-IL", {
                    timeZone: USER_TIMEZONE,
                    day: "numeric",
                  })}
                </span>
                <span className="mt-1 flex flex-wrap justify-center gap-0.5 px-0.5">
                  {list.slice(0, 3).map((e) => (
                    <span key={e.id} className="glow-dot h-1.5 w-1.5" title={e.summary} />
                  ))}
                  {list.length > 3 && (
                    <span className="text-[9px] text-zinc-500">+{list.length - 3}</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-3xl border border-zinc-800/80 bg-surface/90 p-4">
        <h3 className="text-sm font-semibold text-white">פרטי יום</h3>
        <p className="mt-1 text-xs text-zinc-500">
          {selectedKey
            ? (() => {
                const [y, m, d] = selectedKey.split("-").map(Number);
                const inst = new Date(Date.UTC(y, m - 1, d, 6, 0, 0));
                return inst.toLocaleDateString("he-IL", {
                  timeZone: USER_TIMEZONE,
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                });
              })()
            : "בחר יום"}
        </p>
        <ul className="mt-3 space-y-2">
          {selectedEvents.length === 0 && <li className="text-sm text-zinc-500">אין אירועים</li>}
          {selectedEvents.map((e) => {
            const iso = eventDateTimeToIso(e.start ?? undefined);
            return (
              <li
                key={e.id}
                className="rounded-2xl border border-zinc-800/60 bg-bg/40 px-3 py-2 text-sm text-zinc-100"
              >
                <div className="flex items-start justify-between gap-2">
                  <span>{e.summary}</span>
                  {e.htmlLink && (
                    <a
                      href={e.htmlLink}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 text-[11px] text-accent hover:underline"
                    >
                      פתח
                    </a>
                  )}
                </div>
                {iso && (
                  <p className="mt-1 text-[11px] text-zinc-500">
                    {new Date(iso).toLocaleString("he-IL", {
                      timeZone: USER_TIMEZONE,
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
