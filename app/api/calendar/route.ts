import {
  createEvent,
  deleteEvent,
  listPrimaryEvents,
  updateEvent,
} from "@/lib/googleCalendar";
import { getCalendarAccessToken } from "@/lib/calendarAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const access = await getCalendarAccessToken();
  if (!access) {
    return Response.json({ error: "Unauthorized", connected: false }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const timeMinParam = searchParams.get("timeMin");
  const timeMaxParam = searchParams.get("timeMax");

  const timeMin = timeMinParam
    ? new Date(timeMinParam)
    : new Date(Date.now() - 7 * 86400000);
  const timeMax = timeMaxParam
    ? new Date(timeMaxParam)
    : new Date(Date.now() + 90 * 86400000);

  if (Number.isNaN(timeMin.getTime()) || Number.isNaN(timeMax.getTime())) {
    return Response.json({ error: "Invalid date range" }, { status: 400 });
  }
  try {
    const events = await listPrimaryEvents(access, timeMin, timeMax);
    return Response.json({ events, connected: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Calendar error";
    return Response.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const access = await getCalendarAccessToken();
  if (!access) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  let body: { summary?: string; title?: string; description?: string; start?: string; end?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const summary = body.summary ?? body.title;
  if (!summary || !body.start || !body.end) {
    return Response.json({ error: "summary (or title), start, end required" }, { status: 400 });
  }
  try {
    const created = await createEvent(access, {
      summary,
      description: body.description,
      start: body.start,
      end: body.end,
    });
    return Response.json({ event: created });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Create failed";
    return Response.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const access = await getCalendarAccessToken();
  if (!access) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  let body: {
    id?: string;
    event_id?: string;
    summary?: string;
    title?: string;
    description?: string | null;
    start?: string;
    end?: string;
  };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const id = body.id ?? body.event_id;
  if (!id) {
    return Response.json({ error: "id or event_id required" }, { status: 400 });
  }
  try {
    const updated = await updateEvent(access, id, {
      summary: body.summary ?? body.title,
      description: body.description,
      start: body.start,
      end: body.end,
    });
    return Response.json({ event: updated });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Update failed";
    return Response.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const access = await getCalendarAccessToken();
  if (!access) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const id = new URL(req.url).searchParams.get("id");
  if (!id) {
    return Response.json({ error: "id query param required" }, { status: 400 });
  }
  try {
    await deleteEvent(access, id);
    return Response.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Delete failed";
    return Response.json({ error: message }, { status: 500 });
  }
}
