import { NextRequest, NextResponse } from "next/server";

import { getWorkspace } from "@/lib/database";
import { verifySlackSignature } from "@/lib/slack-client";
import { WebClient } from "@slack/web-api";

interface SlackEventPayload {
  type: string;
  challenge?: string;
  team_id?: string;
  event?: {
    type?: string;
    channel?: string;
    text?: string;
    user?: string;
    thread_ts?: string;
  };
}

async function replyToMention(payload: SlackEventPayload) {
  if (!payload.team_id || !payload.event?.channel) {
    return;
  }

  const workspace = await getWorkspace(payload.team_id);
  if (!workspace) {
    return;
  }

  const client = new WebClient(workspace.accessToken);

  await client.chat.postMessage({
    channel: payload.event.channel,
    thread_ts: payload.event.thread_ts,
    text: "Digest bot is active. I post a daily summary thread in #general at 8:00 AM based on yesterday's channel activity."
  });
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const timestamp = request.headers.get("x-slack-request-timestamp");
  const signature = request.headers.get("x-slack-signature");

  const valid = verifySlackSignature({
    body: rawBody,
    timestamp,
    signature
  });

  if (!valid) {
    return NextResponse.json({ error: "Invalid Slack signature." }, { status: 401 });
  }

  const payload = JSON.parse(rawBody) as SlackEventPayload;

  if (payload.type === "url_verification" && payload.challenge) {
    return NextResponse.json({ challenge: payload.challenge });
  }

  if (payload.type === "event_callback" && payload.event?.type === "app_mention") {
    await replyToMention(payload);
  }

  return NextResponse.json({ ok: true });
}
