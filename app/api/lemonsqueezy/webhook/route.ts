import crypto from "node:crypto";

import { NextRequest, NextResponse } from "next/server";

import { upsertPurchase } from "@/lib/database";

interface LemonWebhookPayload {
  meta?: {
    event_name?: string;
    custom_data?: {
      team_id?: string;
      team_name?: string;
      email?: string;
    };
  };
  data?: {
    id?: string;
    attributes?: {
      user_email?: string;
      status?: string;
      custom_data?: {
        team_id?: string;
        team_name?: string;
        email?: string;
      };
    };
  };
}

function verifyLemonSignature(rawBody: string, signature: string | null) {
  const secret = process.env.LEMON_SQUEEZY_WEBHOOK_SECRET;

  if (!secret) {
    throw new Error("LEMON_SQUEEZY_WEBHOOK_SECRET is not set.");
  }

  if (!signature) {
    return false;
  }

  const digest = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");

  if (digest.length !== signature.length) {
    return false;
  }

  return crypto.timingSafeEqual(Buffer.from(digest), Buffer.from(signature));
}

function extractTeamId(payload: LemonWebhookPayload) {
  return (
    payload.meta?.custom_data?.team_id ?? payload.data?.attributes?.custom_data?.team_id ?? null
  );
}

function extractEmail(payload: LemonWebhookPayload) {
  return (
    payload.meta?.custom_data?.email ??
    payload.data?.attributes?.custom_data?.email ??
    payload.data?.attributes?.user_email ??
    "unknown@unknown.com"
  );
}

function eventIsActive(eventName: string | undefined, status: string | undefined) {
  const activeEvents = new Set([
    "order_created",
    "subscription_created",
    "subscription_payment_success"
  ]);

  const inactiveEvents = new Set([
    "subscription_cancelled",
    "subscription_expired",
    "subscription_paused",
    "subscription_payment_failed"
  ]);

  if (eventName && activeEvents.has(eventName)) {
    return true;
  }

  if (eventName && inactiveEvents.has(eventName)) {
    return false;
  }

  return status === "active";
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-signature");

  const valid = verifyLemonSignature(rawBody, signature);

  if (!valid) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  const payload = JSON.parse(rawBody) as LemonWebhookPayload;
  const teamId = extractTeamId(payload);

  if (!teamId) {
    return NextResponse.json({ error: "Missing team_id in custom data." }, { status: 400 });
  }

  const eventName = payload.meta?.event_name;
  const orderId = payload.data?.id ?? `event-${Date.now()}`;
  const status = payload.data?.attributes?.status;

  await upsertPurchase({
    teamId,
    orderId,
    customerEmail: extractEmail(payload),
    status: eventIsActive(eventName, status) ? "active" : "inactive"
  });

  return NextResponse.json({ ok: true });
}
