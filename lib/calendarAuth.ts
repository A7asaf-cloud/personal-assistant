import { cookies } from "next/headers";
import { google } from "googleapis";

const REFRESH_COOKIE = "pa_google_refresh";
const EMAIL_COOKIE = "pa_google_email";

export function getOAuthRedirectUri() {
  const explicit = process.env.GOOGLE_REDIRECT_URI?.trim();
  if (explicit) return explicit;
  const base =
    process.env.NEXTAUTH_URL?.replace(/\/$/, "") ??
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");
  return `${base}/api/auth/google/callback`;
}

export function createOAuth2Client() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("Missing GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET");
  }
  return new google.auth.OAuth2(clientId, clientSecret, getOAuthRedirectUri());
}

export const calendarCookieNames = { refresh: REFRESH_COOKIE, email: EMAIL_COOKIE };

export async function getRefreshTokenFromStorage(): Promise<string | null> {
  const fromEnv = process.env.GOOGLE_REFRESH_TOKEN?.trim();
  if (fromEnv) return fromEnv;
  const jar = cookies();
  return jar.get(REFRESH_COOKIE)?.value ?? null;
}

/** Returns a short-lived access token for Calendar API calls. */
export async function getCalendarAccessToken(): Promise<string | null> {
  const refresh = await getRefreshTokenFromStorage();
  if (!refresh) return null;
  try {
    const oauth2 = createOAuth2Client();
    oauth2.setCredentials({ refresh_token: refresh });
    const { credentials } = await oauth2.refreshAccessToken();
    return credentials.access_token ?? null;
  } catch {
    return null;
  }
}

export async function getCalendarConnectionMeta(): Promise<{ connected: boolean; email?: string }> {
  const refresh = await getRefreshTokenFromStorage();
  if (!refresh) return { connected: false };
  const token = await getCalendarAccessToken();
  const jar = cookies();
  const email = jar.get(EMAIL_COOKIE)?.value;
  return { connected: !!token, email: email ?? undefined };
}
