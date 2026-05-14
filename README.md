# Personal assistant (Next.js)

Hebrew RTL personal assistant: **Google Calendar** (OAuth + read/write), local tasks, and Anthropic chat with **natural-language calendar intents**.

## Run locally

```bash
npm install
cp .env.example .env.local   # Windows: copy .env.example .env.local
npm run dev
```

Fill at least `ANTHROPIC_API_KEY`, `GOOGLE_CLIENT_ID`, and `GOOGLE_CLIENT_SECRET`. Set **`GOOGLE_REDIRECT_URI`** to match Google Cloud (see below), or set **`NEXTAUTH_URL`** to `http://localhost:3000` so the app builds the callback as `{NEXTAUTH_URL}/api/auth/google/callback`.

Open the app → **חבר Google Calendar** → complete OAuth → you return with an httpOnly cookie (and optional `GOOGLE_REFRESH_TOKEN` for `.env` / Vercel).

## Google Cloud Console (Calendar + OAuth)

1. Open [Google Cloud Console](https://console.cloud.google.com/).
2. **Create project** (or pick an existing one).
3. **APIs & Services → Library** → enable **Google Calendar API**.
4. **APIs & Services → Credentials → Create credentials → OAuth client ID** → type **Web application**.
5. Under **Authorized redirect URIs**, add **exactly** (adjust host):
   - Local: `http://localhost:3000/api/auth/google/callback`
   - Production: `https://your-app.vercel.app/api/auth/google/callback`
6. Copy **Client ID** and **Client secret** into `.env.local` as `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`.
7. Set `GOOGLE_REDIRECT_URI` to the same callback URL you registered (recommended), or rely on `NEXTAUTH_URL` + auto path.

### Scopes used

The app requests:

- `https://www.googleapis.com/auth/calendar`
- `https://www.googleapis.com/auth/calendar.events`
- plus `openid email profile` for displaying the connected account.

## Calendar behavior

- **Read**: `GET /api/calendar` loads **primary** calendar from **7 days ago** through **90 days ahead** (override with `timeMin` / `timeMax` query params if needed).
- **Create / update / delete from chat**: the model may append hidden blocks `---CAL_INTENT--- … ---END_CAL_INTENT---` with JSON. The UI strips them and calls `/api/calendar` (POST / PATCH / DELETE). Confirmations are in **Hebrew** (for example `✅ נוסף ליומן`).

## GitHub + phone + desktop

Push this repo to GitHub, then deploy on **Vercel** (or similar) so you get an `https://…` URL for both phone and computer. Set the same environment variables in the host dashboard, including **`GOOGLE_REDIRECT_URI`** for production and the matching entry in Google OAuth.

## Security

Never commit `.env` / `.env.local` or paste `GOOGLE_REFRESH_TOKEN` into Git. Only commit `.env.example`.
