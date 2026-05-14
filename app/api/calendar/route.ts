import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { createEvent, listPrimaryEvents, updateEvent } from "@/lib/googleCalendar";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.accessToken) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const timeMin = searchParams.get("timeMin");
  const timeMax = searchParams.get("timeMax");
  if (!timeMin || !timeMax) {
    return Response.json({ error: "timeMin and timeMax (ISO) required" }, { status: 400 });
  }
  const min = new Date(timeMin);
  const max = new Date(timeMax);
  if (Number.isNaN(min.getTime()) || Number.isNaN(max.getTime())) {
    return Response.json({ error: "Invalid date range" }, { status: 400 });
  }
  try {
    const events = await listPrimaryEvents(session.accessToken, min, max);
    return Response.json({ events });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Calendar error";
    return Response.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.accessToken) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  let body: { summary?: string; description?: string; start?: string; end?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!body.summary || !body.start || !body.end) {
    return Response.json({ error: "summary, start, end required" }, { status: 400 });
  }
  try {
    const created = await createEvent(session.accessToken, {
      summary: body.summary,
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
  const session = await getServerSession(authOptions);
  if (!session?.accessToken) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  let body: {
    id?: string;
    summary?: string;
    description?: string | null;
    start?: string;
    end?: string;
  };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!body.id) {
    return Response.json({ error: "id required" }, { status: 400 });
  }
  try {
    const updated = await updateEvent(session.accessToken, body.id, {
      summary: body.summary,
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
