import crypto from "node:crypto";

import { WebClient } from "@slack/web-api";

import type { DigestSummary } from "@/lib/openai-client";

export interface SlackOAuthResponse {
  accessToken: string;
  teamId: string;
  teamName: string;
  teamDomain: string;
  botUserId: string;
}

export interface ChannelMessage {
  ts: string;
  userId: string;
  author: string;
  text: string;
}

function requiredEnv(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function getRedirectUri() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!appUrl) {
    throw new Error("NEXT_PUBLIC_APP_URL must be configured for Slack OAuth.");
  }
  return `${appUrl}/api/slack/oauth`;
}

export function buildSlackOAuthUrl(state: string) {
  const clientId = requiredEnv("SLACK_CLIENT_ID");
  const params = new URLSearchParams({
    client_id: clientId,
    scope:
      "channels:history,channels:read,chat:write,groups:history,groups:read,im:history,mpim:history,team:read,users:read",
    user_scope: "",
    redirect_uri: getRedirectUri(),
    state
  });

  return `https://slack.com/oauth/v2/authorize?${params.toString()}`;
}

export async function exchangeOAuthCode(code: string): Promise<SlackOAuthResponse> {
  const body = new URLSearchParams({
    client_id: requiredEnv("SLACK_CLIENT_ID"),
    client_secret: requiredEnv("SLACK_CLIENT_SECRET"),
    code,
    redirect_uri: getRedirectUri()
  });

  const response = await fetch("https://slack.com/api/oauth.v2.access", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body
  });

  if (!response.ok) {
    throw new Error(`Slack OAuth request failed with ${response.status}.`);
  }

  const payload = (await response.json()) as {
    ok: boolean;
    error?: string;
    access_token?: string;
    team?: {
      id?: string;
      name?: string;
    };
    bot_user_id?: string;
    team_name?: string;
    team_id?: string;
    team_domain?: string;
  };

  if (!payload.ok || !payload.access_token || !payload.team?.id) {
    throw new Error(payload.error ?? "Slack OAuth failed.");
  }

  return {
    accessToken: payload.access_token,
    teamId: payload.team.id,
    teamName: payload.team.name ?? payload.team_name ?? "Unknown Team",
    teamDomain: payload.team_domain ?? "",
    botUserId: payload.bot_user_id ?? ""
  };
}

export async function resolveChannelIdByName(
  accessToken: string,
  channelName = "general"
) {
  const client = new WebClient(accessToken);

  let cursor: string | undefined;
  do {
    const response = await client.conversations.list({
      types: "public_channel,private_channel",
      exclude_archived: true,
      limit: 200,
      cursor
    });

    if (!response.ok) {
      throw new Error(response.error ?? "Unable to list Slack channels.");
    }

    const found = response.channels?.find((channel) => channel.name === channelName);

    if (found?.id) {
      return found.id;
    }

    cursor = response.response_metadata?.next_cursor || undefined;
  } while (cursor);

  throw new Error(`Could not find channel #${channelName}.`);
}

async function resolveUserName(client: WebClient, userId: string) {
  try {
    const response = await client.users.info({ user: userId });
    if (!response.ok || !response.user) {
      return userId;
    }

    const profile = response.user.profile;

    return (
      profile?.display_name ||
      profile?.real_name ||
      response.user.real_name ||
      response.user.name ||
      userId
    );
  } catch {
    return userId;
  }
}

export async function fetchChannelMessages(
  accessToken: string,
  channelId: string,
  oldestUnix: number,
  latestUnix: number
): Promise<ChannelMessage[]> {
  const client = new WebClient(accessToken);
  const messages: ChannelMessage[] = [];

  let cursor: string | undefined;
  do {
    const response = await client.conversations.history({
      channel: channelId,
      oldest: oldestUnix.toString(),
      latest: latestUnix.toString(),
      inclusive: true,
      limit: 200,
      cursor
    });

    if (!response.ok) {
      throw new Error(response.error ?? "Unable to read Slack channel history.");
    }

    for (const message of response.messages ?? []) {
      if (!message.ts || !message.text || message.subtype) {
        continue;
      }
      messages.push({
        ts: message.ts,
        userId: message.user ?? "unknown",
        author: message.user ?? "unknown",
        text: message.text
      });
    }

    cursor = response.response_metadata?.next_cursor || undefined;
  } while (cursor);

  const uniqueUsers = Array.from(new Set(messages.map((entry) => entry.userId)));
  const resolvedNames = new Map<string, string>();

  for (const userId of uniqueUsers) {
    resolvedNames.set(userId, await resolveUserName(client, userId));
  }

  return messages
    .map((entry) => ({
      ...entry,
      author: resolvedNames.get(entry.userId) ?? entry.userId
    }))
    .sort((a, b) => Number(a.ts) - Number(b.ts));
}

function sectionAsBullets(lines: string[]) {
  if (lines.length === 0) {
    return "- None identified yesterday.";
  }
  return lines.map((line) => `- ${line}`).join("\n");
}

export async function postDigestThread(params: {
  accessToken: string;
  channelId: string;
  dateLabel: string;
  summary: DigestSummary;
  sourceMessageCount: number;
}) {
  const client = new WebClient(params.accessToken);

  const parent = await client.chat.postMessage({
    channel: params.channelId,
    text: `Daily AI Digest (${params.dateLabel})\n${params.summary.headline}`,
    mrkdwn: true,
    blocks: [
      {
        type: "header",
        text: {
          type: "plain_text",
          text: `Daily AI Digest · ${params.dateLabel}`,
          emoji: true
        }
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `*${params.summary.headline}*\nAnalyzed *${params.sourceMessageCount}* messages from yesterday.`
        }
      }
    ]
  });

  if (!parent.ok || !parent.ts) {
    throw new Error(parent.error ?? "Could not post digest parent message.");
  }

  await client.chat.postMessage({
    channel: params.channelId,
    thread_ts: parent.ts,
    text: `Key decisions\n${sectionAsBullets(params.summary.decisions)}`
  });

  const actionLines = params.summary.actionItems.map((item) => {
    const due = item.due ? ` (due ${item.due})` : "";
    return `${item.owner}: ${item.task}${due}`;
  });

  await client.chat.postMessage({
    channel: params.channelId,
    thread_ts: parent.ts,
    text: `Action items by owner\n${sectionAsBullets(actionLines)}`
  });

  await client.chat.postMessage({
    channel: params.channelId,
    thread_ts: parent.ts,
    text: `Blockers raised\n${sectionAsBullets(params.summary.blockers)}`
  });

  return parent.ts;
}

export function verifySlackSignature(params: {
  body: string;
  timestamp: string | null;
  signature: string | null;
}) {
  const signingSecret = process.env.SLACK_SIGNING_SECRET;
  if (!signingSecret) {
    return true;
  }

  if (!params.timestamp || !params.signature) {
    return false;
  }

  const fiveMinutes = 60 * 5;
  const now = Math.floor(Date.now() / 1000);

  if (Math.abs(now - Number(params.timestamp)) > fiveMinutes) {
    return false;
  }

  const basestring = `v0:${params.timestamp}:${params.body}`;
  const digest = crypto
    .createHmac("sha256", signingSecret)
    .update(basestring)
    .digest("hex");

  const expectedSignature = `v0=${digest}`;

  if (expectedSignature.length !== params.signature.length) {
    return false;
  }

  return crypto.timingSafeEqual(
    Buffer.from(expectedSignature),
    Buffer.from(params.signature)
  );
}
