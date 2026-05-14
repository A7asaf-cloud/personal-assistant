export type CalendarIntent =
  | {
      action: "create_event";
      title: string;
      start: string;
      end: string;
      description?: string;
    }
  | {
      action: "update_event";
      event_id: string;
      title?: string;
      start?: string;
      end?: string;
      description?: string;
    }
  | { action: "delete_event"; event_id: string };

const BLOCK_START = "---CAL_INTENT---";
const BLOCK_END = "---END_CAL_INTENT---";

export function extractCalendarIntentsFromAssistantText(text: string): CalendarIntent[] {
  const out: CalendarIntent[] = [];
  let cursor = 0;
  while (cursor < text.length) {
    const start = text.indexOf(BLOCK_START, cursor);
    if (start === -1) break;
    const end = text.indexOf(BLOCK_END, start + BLOCK_START.length);
    if (end === -1) break;
    const raw = text.slice(start + BLOCK_START.length, end).trim();
    try {
      const parsed = JSON.parse(raw) as unknown;
      const intent = normalizeIntent(parsed);
      if (intent) out.push(intent);
    } catch {
      /* ignore malformed */
    }
    cursor = end + BLOCK_END.length;
  }
  return out;
}

function normalizeIntent(parsed: unknown): CalendarIntent | null {
  if (!parsed || typeof parsed !== "object") return null;
  const o = parsed as Record<string, unknown>;
  const action = o.action;
  if (action === "create_event") {
    const title = typeof o.title === "string" ? o.title : typeof o.summary === "string" ? o.summary : "";
    const start = typeof o.start === "string" ? o.start : "";
    const end = typeof o.end === "string" ? o.end : "";
    if (!title || !start || !end) return null;
    return {
      action: "create_event",
      title,
      start,
      end,
      description: typeof o.description === "string" ? o.description : undefined,
    };
  }
  if (action === "update_event") {
    const event_id =
      typeof o.event_id === "string" ? o.event_id : typeof o.id === "string" ? o.id : "";
    if (!event_id) return null;
    return {
      action: "update_event",
      event_id,
      title: typeof o.title === "string" ? o.title : undefined,
      start: typeof o.start === "string" ? o.start : undefined,
      end: typeof o.end === "string" ? o.end : undefined,
      description: typeof o.description === "string" ? o.description : undefined,
    };
  }
  if (action === "delete_event") {
    const event_id =
      typeof o.event_id === "string" ? o.event_id : typeof o.id === "string" ? o.id : "";
    if (!event_id) return null;
    return { action: "delete_event", event_id };
  }
  return null;
}

export function stripCalendarIntentMarkers(text: string): string {
  let out = text;
  while (true) {
    const start = out.indexOf(BLOCK_START);
    if (start === -1) break;
    const end = out.indexOf(BLOCK_END, start + BLOCK_START.length);
    if (end === -1) break;
    out = `${out.slice(0, start)}${out.slice(end + BLOCK_END.length)}`.trimEnd();
  }
  return out.trimEnd();
}
