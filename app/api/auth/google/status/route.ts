import { getCalendarConnectionMeta } from "@/lib/calendarAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const meta = await getCalendarConnectionMeta();
  return Response.json(meta);
}
