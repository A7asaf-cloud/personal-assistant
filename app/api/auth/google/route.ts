import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { createOAuth2Client } from "@/lib/calendarAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Starts Google OAuth for Calendar. The redirect URI must be configured as:
 * {origin}/api/auth/google/callback (see GOOGLE_REDIRECT_URI in .env.example).
 */
export async function GET() {
  const oauth2 = createOAuth2Client();
  const state = randomBytes(16).toString("hex");
  const url = oauth2.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    state,
    scope: [
      "openid",
      "email",
      "profile",
      "https://www.googleapis.com/auth/calendar",
      "https://www.googleapis.com/auth/calendar.events",
    ].join(" "),
  });
  const res = NextResponse.redirect(url);
  res.cookies.set("gc_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 600,
    secure: process.env.NODE_ENV === "production",
  });
  return res;
}
