import { google, calendar_v3 } from "googleapis";

export function getCalendarClient(accessToken: string) {
  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: accessToken });
  return google.calendar({ version: "v3", auth });
}

export type CalendarEventBrief = {
  id: string;
  summary: string;
  start?: calendar_v3.Schema$EventDateTime | null;
  end?: calendar_v3.Schema$EventDateTime | null;
  htmlLink?: string | null;
};

export function toBriefEvent(e: calendar_v3.Schema$Event): CalendarEventBrief {
  return {
    id: e.id ?? "",
    summary: e.summary ?? "(ללא כותרת)",
    start: e.start ?? null,
    end: e.end ?? null,
    htmlLink: e.htmlLink ?? null,
  };
}

export async function listPrimaryEvents(
  accessToken: string,
  timeMin: Date,
  timeMax: Date
): Promise<CalendarEventBrief[]> {
  const cal = getCalendarClient(accessToken);
  const res = await cal.events.list({
    calendarId: "primary",
    timeMin: timeMin.toISOString(),
    timeMax: timeMax.toISOString(),
    singleEvents: true,
    orderBy: "startTime",
    maxResults: 2500,
  });
  const items = res.data.items ?? [];
  return items.filter((x) => x.id).map((x) => toBriefEvent(x));
}

export async function createEvent(
  accessToken: string,
  body: {
    summary: string;
    description?: string;
    start: string;
    end: string;
    timeZone?: string;
  }
) {
  const cal = getCalendarClient(accessToken);
  const timeZone = body.timeZone ?? "Asia/Jerusalem";
  const res = await cal.events.insert({
    calendarId: "primary",
    requestBody: {
      summary: body.summary,
      description: body.description,
      start: { dateTime: body.start, timeZone },
      end: { dateTime: body.end, timeZone },
    },
  });
  return res.data;
}

export async function updateEvent(
  accessToken: string,
  eventId: string,
  patch: {
    summary?: string;
    description?: string | null;
    start?: string;
    end?: string;
    timeZone?: string;
  }
) {
  const cal = getCalendarClient(accessToken);
  const timeZone = patch.timeZone ?? "Asia/Jerusalem";
  const requestBody: calendar_v3.Schema$Event = {};
  if (patch.summary !== undefined) requestBody.summary = patch.summary;
  if (patch.description !== undefined) {
    requestBody.description = patch.description ?? undefined;
  }
  if (patch.start) requestBody.start = { dateTime: patch.start, timeZone };
  if (patch.end) requestBody.end = { dateTime: patch.end, timeZone };
  const res = await cal.events.patch({
    calendarId: "primary",
    eventId,
    requestBody,
  });
  return res.data;
}

export async function deleteEvent(accessToken: string, eventId: string) {
  const cal = getCalendarClient(accessToken);
  await cal.events.delete({ calendarId: "primary", eventId });
}
