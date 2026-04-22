# Slack AI Summarizer

Slack AI Summarizer is a Next.js 15 App Router product that connects to Slack, summarizes yesterday's channel activity with OpenAI, and posts a daily digest thread in `#general` at 8:00 AM.

## Core workflow

1. User purchases via Stripe Payment Link from landing page.
2. Stripe webhook records paid billing email.
3. User unlocks dashboard with billing email (cookie-based access).
4. User connects Slack workspace through OAuth.
5. Daily cron calls `/api/cron/daily-digest`, which:
   - pulls yesterday's channel messages,
   - extracts decisions/action items/blockers with OpenAI,
   - posts a parent digest + thread replies in Slack,
   - stores digest history locally.

## Tech stack

- Next.js 15 App Router + TypeScript
- Tailwind CSS v4
- shadcn-style UI components in `components/ui`
- Slack API (`@slack/web-api`)
- OpenAI API (`openai`)
- Stripe webhook signature verification (custom, no Stripe SDK)
- Filesystem JSON persistence in `.data/store.json`

## Environment variables

Copy `.env.example` to `.env.local` and configure:

- `NEXT_PUBLIC_STRIPE_PAYMENT_LINK`
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `SLACK_CLIENT_ID`
- `SLACK_CLIENT_SECRET`
- `SLACK_REDIRECT_URI`
- `SLACK_SIGNING_SECRET`
- `OPENAI_API_KEY`
- `CRON_SECRET`
- `ACCESS_COOKIE_SECRET`

## Local development

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
npm run start
```

## API routes

- `GET /api/health` -> `{ "status": "ok" }`
- `GET /api/auth/slack` -> Slack OAuth start/callback
- `POST /api/webhooks/slack` -> Slack events webhook
- `GET|POST /api/cron/daily-digest` -> digest generation job
- `POST /api/payments/webhook` -> Stripe webhook ingestion
- `POST /api/payments/claim` -> unlock access cookie via paid email
- `POST /api/auth/logout` -> clear access cookies

## Scheduling at 8:00 AM

Call `GET /api/cron/daily-digest` daily at 8:00 AM from your scheduler (Vercel Cron, GitHub Actions, or any external cron service) and pass `Authorization: Bearer <CRON_SECRET>`.
