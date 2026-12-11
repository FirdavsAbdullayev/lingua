# Lingua — Personal English Learning Space

React + Vite + Express + Supabase. Built mobile-first for a compact Android phone such as Samsung Galaxy A07.

## 1. Requirements
- Node.js 20 or newer
- A Supabase project
- Up to five OpenAI-compatible AI API endpoints (optional until AI is used)

## 2. Install
```bash
npm install
cp .env.example .env
```
On Windows PowerShell, copy the env template with:
```powershell
Copy-Item .env.example .env
```

## 3. Supabase setup
1. Create a private Supabase project.
2. Open **SQL Editor** and run `supabase/schema.sql`.
3. In Project Settings → API, copy the Project URL and anon/public key.
4. Put them in `.env` as `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
5. In Supabase Authentication settings, enable email/password sign-in. Create your one account from Authentication → Users, then disable public signups. The website intentionally shows login only, not public registration.

The SQL enables Row Level Security (RLS). Each signed-in user can access only their own rows. Never put the Supabase service-role key in the browser.

## 4. AI fallback setup
The AI server reads up to five OpenAI-compatible providers from `.env` in priority order: `AI_1_*` through `AI_5_*`. Fill `NAME`, `BASE_URL`, `API_KEY`, and `MODEL` for each provider. When a provider is rate-limited, out of quota, unauthorized, times out, or has a temporary server error, the server tries the next configured provider. API keys are server-only and must not use the `VITE_` prefix.

Providers must expose a compatible `POST /chat/completions` endpoint. Provider-specific non-compatible APIs need an adapter before they can be added.

## 5. Run locally
```bash
npm run dev
```
Vite serves the web app and Express serves the AI endpoint on port 8787. The app uses `/api/ai/chat`; when deploying, configure the host/reverse proxy to route `/api` to the Express server.

## 6. Build
```bash
npm run build
```

## Features
- Dark and light themes, persisted in the account and on the device.
- Responsive, touch-first layout and mobile bottom navigation.
- Private Supabase account, vocabulary, review scheduling, tasks, and notes.
- Bulk vocabulary import using `English — Uzbek — Example` per line.
- English pronunciation via browser speech synthesis.
- AI tutor with server-side five-provider fallback.
