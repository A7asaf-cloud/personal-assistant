import { NextResponse } from "next/server";
import { calendarCookieNames } from "@/lib/calendarAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(calendarCookieNames.refresh, "", { path: "/", maxAge: 0 });
  res.cookies.set(calendarCookieNames.email, "", { path: "/", maxAge: 0 });
  res.cookies.set("gc_oauth_state", "", { path: "/", maxAge: 0 });
  return res;
}
