import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createOAuth2Client, calendarCookieNames } from "@/lib/calendarAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function decodeJwtEmail(idToken: string | undefined | null): string | undefined {
  if (!idToken) return undefined;
  const parts = idToken.split(".");
  if (parts.length < 2) return undefined;
  try {
    const json = Buffer.from(parts[1], "base64url").toString("utf8");
    const payload = JSON.parse(json) as { email?: string };
    return typeof payload.email === "string" ? payload.email : undefined;
  } catch {
    return undefined;
  }
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const err = url.searchParams.get("error");

  if (err) {
    return new NextResponse(`שגיאת OAuth: ${err}`, { status: 400, headers: { "content-type": "text/plain; charset=utf-8" } });
  }
  if (!code || !state) {
    return new NextResponse("חסרים פרמטרים מהגוגל", { status: 400, headers: { "content-type": "text/plain; charset=utf-8" } });
  }

  const jar = cookies();
  const expected = jar.get("gc_oauth_state")?.value;
  if (!expected || expected !== state) {
    return new NextResponse("אימות state נכשל — נסה שוב", { status: 400, headers: { "content-type": "text/plain; charset=utf-8" } });
  }

  try {
    const oauth2 = createOAuth2Client();
    const { tokens } = await oauth2.getToken({ code });
    const refresh = tokens.refresh_token;
    if (!refresh) {
      return new NextResponse(
        "לא התקבל refresh token. נסה שוב ובחר חשבון אחר או הסר את הגישה ליישום ב-Google Account והתחבר מחדש.",
        { status: 400, headers: { "content-type": "text/plain; charset=utf-8" } }
      );
    }

    const email = decodeJwtEmail(tokens.id_token);

    const html = `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>חיבור Google Calendar</title>
  <style>
    body { font-family: system-ui, sans-serif; background:#080810; color:#e4e4e7; padding:24px; max-width:720px; margin:0 auto; }
    pre { background:#161625; padding:12px; border-radius:12px; overflow:auto; border:1px solid #27273a; }
    a { color:#7c6fff; }
    .ok { color:#86efac; }
  </style>
</head>
<body>
  <h1 class="ok">✅ חיבור Google Calendar הושלם</h1>
  <p>האפליקציה שמרה את החיבור בדפדפן (עוגייה מאובטחת). אפשר לחזור לאפליקציה.</p>
  <p><a href="/">חזרה לאפליקציה</a></p>
  <hr style="border-color:#27273a;margin:24px 0" />
  <h2>אופציונלי: שמירה ב־Vercel / .env (שרת)</h2>
  <p>אם תרצה שהשרת ישתמש ב־refresh token גם בלי עוגייה (למשל סביבת שרת), העתק ל־<code>GOOGLE_REFRESH_TOKEN</code>:</p>
  <pre>${escapeHtml(refresh)}</pre>
  <p>אל תשתף את הערך הזה בפומבי ואל תעלה אותו ל־GitHub.</p>
</body>
</html>`;

    const res = new NextResponse(html, {
      status: 200,
      headers: { "content-type": "text/html; charset=utf-8" },
    });

    res.cookies.set("gc_oauth_state", "", { path: "/", maxAge: 0 });
    res.cookies.set(calendarCookieNames.refresh, refresh, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 180,
      secure: process.env.NODE_ENV === "production",
    });
    if (email) {
      res.cookies.set(calendarCookieNames.email, email, {
        httpOnly: false,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 180,
        secure: process.env.NODE_ENV === "production",
      });
    }
    return res;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return new NextResponse(`שגיאה בהחלפת קוד: ${escapeHtml(msg)}`, {
      status: 500,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }
}

function escapeHtml(s: string) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
