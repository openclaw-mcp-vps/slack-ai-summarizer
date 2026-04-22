import { createHmac, timingSafeEqual } from "node:crypto";

import axios from "axios";
import { WebClient } from "@slack/web-api";

import type { DigestResult } from "@/lib/openai";

export type SlackOAuthExchangeResult = {
  ok: true;
  accessToken: string;
  scope: string;
  botUserId: string;
  teamId: string;
  teamName: string;
};

export type DigestSourceMessage = {
  channelId: string;
  channelName: string;
  userId: string;
  userName: string;
  text: string;
  ts: string;
};

type SlackChannel = {
  id: string;
  name: string;
};

const DEFAULT_SCOPES =
  process.env.SLACK_BOT_SCOPES ||
  "channels:read,channels:history,groups:read,groups:history,chat:write,users:read";

function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);

  if (a.length !== b.length) {
    return false;
  }

  return timingSafeEqual(a, b);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

function asSlackChannel(value: unknown): SlackChannel | null {
  if (!isRecord(value)) {
    return null;
  }

  if (typeof value.id !== "string" || typeof value.name !== "string") {
    return null;
  }

  return {
    id: value.id,
    name: value.name,
  };
}

export function buildSlackAuthUrl(params: {
  state: string;
  redirectUri: string;
}): string {
  if (!process.env.SLACK_CLIENT_ID) {
    throw new Error("SLACK_CLIENT_ID is not configured.");
  }

  const search = new URLSearchParams({
    client_id: process.env.SLACK_CLIENT_ID,
    scope: DEFAULT_SCOPES,
    redirect_uri: params.redirectUri,
    state: params.state,
  });

  return `https://slack.com/oauth/v2/authorize?${search.toString()}`;
}

export async function exchangeCodeForAccessToken(params: {
  code: string;
  redirectUri: string;
}): Promise<SlackOAuthExchangeResult> {
  const clientId = process.env.SLACK_CLIENT_ID;
  const clientSecret = process.env.SLACK_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error("Missing SLACK_CLIENT_ID or SLACK_CLIENT_SECRET.");
  }

  const formBody = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    code: params.code,
    redirect_uri: params.redirectUri,
  });

  const response = await axios.post(
    "https://slack.com/api/oauth.v2.access",
    formBody.toString(),
    {
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
    },
  );

  const body = response.data as Record<string, unknown>;

  if (!body.ok) {
    throw new Error(`Slack OAuth failed: ${String(body.error || "unknown_error")}`);
  }

  const accessToken = typeof body.access_token === "string" ? body.access_token : "";
  const scope = typeof body.scope === "string" ? body.scope : "";
  const botUserId = typeof body.bot_user_id === "string" ? body.bot_user_id : "";
  const team = isRecord(body.team) ? body.team : {};
  const teamId = typeof team.id === "string" ? team.id : "";
  const teamName = typeof team.name === "string" ? team.name : "";

  if (!accessToken || !teamId || !teamName) {
    throw new Error("Slack OAuth response did not include required installation fields.");
  }

  return {
    ok: true,
    accessToken,
    scope,
    botUserId,
    teamId,
    teamName,
  };
}

async function listChannels(client: WebClient): Promise<SlackChannel[]> {
  const channels: SlackChannel[] = [];
  let cursor: string | undefined;

  do {
    const response = await client.conversations.list({
      cursor,
      limit: 200,
      types: "public_channel,private_channel",
      exclude_archived: true,
    });

    const pageChannels = response.channels ?? [];

    for (const raw of pageChannels) {
      const channel = asSlackChannel(raw);
      if (!channel) {
        continue;
      }

      channels.push(channel);
    }

    cursor =
      typeof response.response_metadata?.next_cursor === "string" &&
      response.response_metadata.next_cursor.length > 0
        ? response.response_metadata.next_cursor
        : undefined;
  } while (cursor);

  return channels;
}

export async function resolveDefaultDigestChannel(accessToken: string): Promise<SlackChannel> {
  const client = new WebClient(accessToken);
  const channels = await listChannels(client);

  const general = channels.find((channel) => channel.name === "general");
  if (general) {
    return general;
  }

  if (channels.length > 0) {
    return channels[0];
  }

  throw new Error("No readable Slack channels found. Invite the app to at least one channel.");
}

async function loadUserMap(client: WebClient): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  let cursor: string | undefined;

  do {
    const response = await client.users.list({
      cursor,
      limit: 200,
    });

    const members = response.members ?? [];

    for (const raw of members) {
      if (!isRecord(raw) || typeof raw.id !== "string") {
        continue;
      }

      const profile = isRecord(raw.profile) ? raw.profile : {};
      const displayName =
        (typeof profile.display_name === "string" && profile.display_name.trim()) ||
        (typeof profile.real_name === "string" && profile.real_name.trim()) ||
        (typeof raw.name === "string" && raw.name.trim()) ||
        raw.id;

      map.set(raw.id, displayName);
    }

    cursor =
      typeof response.response_metadata?.next_cursor === "string" &&
      response.response_metadata.next_cursor.length > 0
        ? response.response_metadata.next_cursor
        : undefined;
  } while (cursor);

  return map;
}

function normalizeSlackText(text: string, userMap: Map<string, string>): string {
  return text
    .replace(/<@([A-Z0-9]+)>/g, (_, id: string) => `@${userMap.get(id) || id}`)
    .replace(/<#[A-Z0-9]+\|([^>]+)>/g, "#$1")
    .replace(/<([^|>]+)\|([^>]+)>/g, "$2")
    .replace(/<([^>]+)>/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchChannelMessages(params: {
  client: WebClient;
  channel: SlackChannel;
  oldestUnix: number;
  latestUnix: number;
  userMap: Map<string, string>;
  maxMessages: number;
}): Promise<DigestSourceMessage[]> {
  const { client, channel, oldestUnix, latestUnix, userMap, maxMessages } = params;
  const messages: DigestSourceMessage[] = [];
  let cursor: string | undefined;

  do {
    const response = await client.conversations.history({
      channel: channel.id,
      oldest: oldestUnix.toString(),
      latest: latestUnix.toString(),
      inclusive: false,
      limit: 200,
      cursor,
    });

    const history = response.messages ?? [];

    for (const raw of history) {
      if (!isRecord(raw) || typeof raw.text !== "string" || typeof raw.ts !== "string") {
        continue;
      }

      const subtype = typeof raw.subtype === "string" ? raw.subtype : "";
      if (subtype && subtype !== "thread_broadcast") {
        continue;
      }

      const userId = typeof raw.user === "string" ? raw.user : "system";
      const normalizedText = normalizeSlackText(raw.text, userMap);
      if (!normalizedText) {
        continue;
      }

      messages.push({
        channelId: channel.id,
        channelName: channel.name,
        userId,
        userName: userMap.get(userId) ?? userId,
        text: normalizedText,
        ts: new Date(Number(raw.ts) * 1000).toISOString(),
      });

      if (messages.length >= maxMessages) {
        return messages;
      }
    }

    cursor =
      typeof response.response_metadata?.next_cursor === "string" &&
      response.response_metadata.next_cursor.length > 0
        ? response.response_metadata.next_cursor
        : undefined;
  } while (cursor);

  return messages;
}

export async function fetchWorkspaceMessagesForWindow(params: {
  accessToken: string;
  windowStart: Date;
  windowEnd: Date;
  maxMessages?: number;
}): Promise<DigestSourceMessage[]> {
  const { accessToken, windowStart, windowEnd, maxMessages = 1200 } = params;

  const client = new WebClient(accessToken);
  const channels = await listChannels(client);
  const userMap = await loadUserMap(client);

  const oldestUnix = Math.floor(windowStart.getTime() / 1000);
  const latestUnix = Math.floor(windowEnd.getTime() / 1000);

  const combined: DigestSourceMessage[] = [];

  for (const channel of channels) {
    if (combined.length >= maxMessages) {
      break;
    }

    const remaining = maxMessages - combined.length;
    const channelMessages = await fetchChannelMessages({
      client,
      channel,
      oldestUnix,
      latestUnix,
      userMap,
      maxMessages: remaining,
    });

    combined.push(...channelMessages);
  }

  return combined.sort((a, b) => a.ts.localeCompare(b.ts));
}

function formatSummaryLines(lines: string[], fallback: string): string {
  if (lines.length === 0) {
    return `• ${fallback}`;
  }

  return lines.map((line) => `• ${line}`).join("\n");
}

function formatActionItemsByOwner(actionItems: DigestResult["actionItems"]): string {
  if (actionItems.length === 0) {
    return "No explicit action items were identified in yesterday's channel activity.";
  }

  const grouped = actionItems.reduce<Record<string, string[]>>((acc, item) => {
    if (!acc[item.owner]) {
      acc[item.owner] = [];
    }

    const dueSuffix = item.dueDate ? ` _(due: ${item.dueDate})_` : "";
    acc[item.owner].push(`• ${item.item}${dueSuffix}`);
    return acc;
  }, {});

  return Object.entries(grouped)
    .map(([owner, items]) => [`*${owner}*`, ...items].join("\n"))
    .join("\n\n");
}

export async function postDigestThread(params: {
  accessToken: string;
  channelId: string;
  channelName: string;
  dateLabel: string;
  digest: DigestResult;
}): Promise<{ threadTs: string }> {
  const { accessToken, channelId, channelName, dateLabel, digest } = params;
  const client = new WebClient(accessToken);

  const parent = await client.chat.postMessage({
    channel: channelId,
    text: `Daily digest for ${dateLabel}`,
    blocks: [
      {
        type: "header",
        text: {
          type: "plain_text",
          text: `Daily Digest (${dateLabel})`,
        },
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `Digest channel: *#${channelName}*\n\n${formatSummaryLines(
            digest.summary,
            "No high-signal updates were detected in yesterday's messages.",
          )}`,
        },
      },
    ],
  });

  const threadTs = parent.ts;
  if (!threadTs) {
    throw new Error("Slack did not return a thread timestamp when posting digest.");
  }

  await client.chat.postMessage({
    channel: channelId,
    thread_ts: threadTs,
    text: "Key decisions",
    blocks: [
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `*Key decisions*\n${formatSummaryLines(
            digest.decisions,
            "No explicit decisions were recorded.",
          )}`,
        },
      },
    ],
  });

  await client.chat.postMessage({
    channel: channelId,
    thread_ts: threadTs,
    text: "Action items by owner",
    blocks: [
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `*Action items by owner*\n${formatActionItemsByOwner(digest.actionItems)}`,
        },
      },
    ],
  });

  await client.chat.postMessage({
    channel: channelId,
    thread_ts: threadTs,
    text: "Blockers raised",
    blocks: [
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `*Blockers raised*\n${formatSummaryLines(
            digest.blockers,
            "No blockers were raised in yesterday's discussion.",
          )}`,
        },
      },
    ],
  });

  return { threadTs };
}

export function verifySlackWebhookSignature(params: {
  body: string;
  timestamp: string | null;
  signature: string | null;
}): boolean {
  const signingSecret = process.env.SLACK_SIGNING_SECRET;

  if (!signingSecret) {
    return true;
  }

  if (!params.timestamp || !params.signature) {
    return false;
  }

  const timestampSeconds = Number(params.timestamp);
  if (Number.isNaN(timestampSeconds)) {
    return false;
  }

  const age = Math.abs(Math.floor(Date.now() / 1000) - timestampSeconds);
  if (age > 60 * 5) {
    return false;
  }

  const base = `v0:${params.timestamp}:${params.body}`;
  const expected = `v0=${createHmac("sha256", signingSecret).update(base).digest("hex")}`;

  return safeEqual(expected, params.signature);
}
