export type AppCalendarEvent = {
  id: string;
  summary: string;
  start?: { dateTime?: string | null; date?: string | null } | null;
  end?: { dateTime?: string | null; date?: string | null } | null;
  htmlLink?: string | null;
};

export type AppTask = {
  id: string;
  title: string;
  urgent: boolean;
  dueAt: string | null;
  completed: boolean;
  createdAt: string;
};

export type ChatMessage = { role: "user" | "assistant"; content: string };