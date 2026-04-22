import { NextRequest, NextResponse } from "next/server";

import { recordSlackEvent } from "@/lib/database";
import { verifySlackWebhookSignature } from "@/lib/slack";

export const runtime = "nodejs";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const timestamp = request.headers.get("x-slack-request-timestamp");
  const signature = request.headers.get("x-slack-signature");

  if (!verifySlackWebhookSignature({ body: rawBody, timestamp, signature })) {
    return NextResponse.json({ ok: false, error: "invalid_signature" }, { status: 401 });
  }

  let payload: Record<string, unknown>;

  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const type = typeof payload.type === "string" ? payload.type : "unknown";

  if (type === "url_verification") {
    return NextResponse.json({ challenge: payload.challenge });
  }

  const event = isRecord(payload.event) ? payload.event : {};
  const teamId = typeof payload.team_id === "string" ? payload.team_id : undefined;
  const eventType = typeof event.type === "string" ? event.type : type;

  await recordSlackEvent({
    type: eventType,
    teamId,
    body: payload,
  });

  return NextResponse.json({ ok: true });
}
