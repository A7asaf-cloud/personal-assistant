import { eventDateTimeToIso } from "@/lib/calendarUtils";
import type { AppCalendarEvent, AppTask } from "@/lib/types";
import { USER_NAME, USER_TIMEZONE } from "@/lib/userContext";

export function buildAssistantContext(params: {
  now: Date;
  events: AppCalendarEvent[];
  tasks: AppTask[];
  displayName?: string | null;
}): string {
  const { now, events, tasks, displayName } = params;
  const name = displayName?.trim() || USER_NAME;
  const openTasks = tasks.filter((t) => !t.completed);
  const payload = {
    userName: name,
    timezone: USER_TIMEZONE,
    currentLocalTime: now.toLocaleString("he-IL", { timeZone: USER_TIMEZONE }),
    upcomingEvents: events.slice(0, 40).map((e) => ({
      id: e.id,
      summary: e.summary,
      start: eventDateTimeToIso(e.start ?? undefined),
      end: eventDateTimeToIso(e.end ?? undefined),
      htmlLink: e.htmlLink,
    })),
    openTasks: openTasks.map((t) => ({
      id: t.id,
      title: t.title,
      urgent: t.urgent,
      dueAt: t.dueAt,
      overdue: t.dueAt ? new Date(t.dueAt) < now && !t.completed : false,
    })),
  };
  return JSON.stringify(payload, null, 2);
}
