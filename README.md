# Slack AI Summarizer

Slack AI Summarizer posts a daily thread in `#general` at 8:00 AM with:
- Key decisions from yesterday
- Action items grouped by owner
- Blockers raised by the team

It is built with Next.js 15 App Router, Slack OAuth, OpenAI summarization, Lemon Squeezy billing, and a cookie-based paywall.

## Local setup

1. Install dependencies:

```bash
npm install
```

2. Copy env template and fill values:

```bash
cp .env.example .env
```

3. Run development server:

```bash
npm run dev
```

4. Run production build:

```bash
npm run build
npm run start
```

## Required environment variables

- `NEXT_PUBLIC_LEMON_SQUEEZY_STORE_ID`
- `NEXT_PUBLIC_LEMON_SQUEEZY_PRODUCT_ID`
- `LEMON_SQUEEZY_WEBHOOK_SECRET`

## Additional integration variables

- `NEXT_PUBLIC_APP_URL`
- `SLACK_CLIENT_ID`
- `SLACK_CLIENT_SECRET`
- `SLACK_SIGNING_SECRET`
- `OPENAI_API_KEY`
- `OPENAI_MODEL`
- `CRON_SECRET`
- `SUMMARY_TIMEZONE`
- `PAYWALL_COOKIE_SECRET`
- `DATABASE_PATH`

## Slack app setup

Configure your Slack app with:
- OAuth redirect URL: `https://your-domain.com/api/slack/oauth`
- Event request URL: `https://your-domain.com/api/slack/webhook`
- Bot token scopes:
  - `channels:history`
  - `channels:read`
  - `chat:write`
  - `groups:history`
  - `groups:read`
  - `im:history`
  - `mpim:history`
  - `team:read`
  - `users:read`

## Billing flow

1. User connects Slack workspace.
2. User opens `/pricing` and starts Lemon checkout.
3. Lemon webhook (`/api/lemonsqueezy/webhook`) marks workspace as active.
4. User clicks "Unlock Dashboard" to set a signed access cookie.

## Daily digest trigger

- Primary path: call `POST /api/cron/daily-summary` from your scheduler at 8:00 AM.
- Optional local scheduler: `instrumentation.ts` starts a `node-cron` job in Node runtime.

When `CRON_SECRET` is set, send:

```http
Authorization: Bearer <CRON_SECRET>
```

## Health check

- `GET /api/health` returns `{ "status": "ok" }`
