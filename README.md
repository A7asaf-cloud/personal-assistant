# Personal assistant (Next.js)

Hebrew RTL personal assistant: Google Calendar, local tasks, and Anthropic chat.

## Run locally

```bash
npm install
cp .env.example .env.local   # Windows: copy .env.example .env.local
npm run dev
```

Fill `ANTHROPIC_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `NEXTAUTH_SECRET`, and `NEXTAUTH_URL` (local: `http://localhost:3000`).

## GitHub + phone + desktop

This app is not a static file you open from GitHub. You **push the code to GitHub**, then **deploy** it to a host (recommended: **Vercel**) so you get an `https://…` URL that works on **phone and computer**.

### 1) Push to GitHub

```bash
git init
git add -A
git commit -m "Initial commit: personal assistant app"
```

On GitHub: **New repository** (empty, no README). Then:

```bash
git remote add origin https://github.com/<YOU>/<REPO>.git
git branch -M main
git push -u origin main
```

### 2) Deploy on Vercel

1. Import the GitHub repo in [Vercel](https://vercel.com/).
2. Add the same environment variables as in `.env.example`.
3. Set **`NEXTAUTH_URL`** to your production URL, e.g. `https://<project>.vercel.app` (no trailing slash).

### 3) Google OAuth redirect

In Google Cloud Console → OAuth client → **Authorized redirect URIs**, add:

- `https://<project>.vercel.app/api/auth/callback/google`

Keep your local redirect too if you still develop locally:

- `http://localhost:3000/api/auth/callback/google`

### 4) Anthropic model

If the default model fails, set **`ANTHROPIC_MODEL`** in Vercel to a model your account supports.

## Security

Never commit `.env` or `.env.local`. Only commit `.env.example`.
