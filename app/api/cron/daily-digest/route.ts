import { NextRequest, NextResponse } from "next/server";

import {
  addDigest,
  getWorkspace,
  hasDigestForTeamDate,
  listWorkspaces,
} from "@/lib/database";
import { generateDailyDigest } from "@/lib/openai";
import { getAccessFromCookieStore } from "@/lib/paywall";
import {
  fetchWorkspaceMessagesForWindow,
  postDigestThread,
  resolveDefaultDigestChannel,
} from "@/lib/slack";

export const runtime = "nodejs";

type RunResult = {
  teamId: string;
  status: "posted" | "skipped" | "failed";
  messageCount?: number;
  threadTs?: string;
  reason?: string;
  error?: string;
};

function getYesterdayWindow(): { start: Date; end: Date; dateLabel: string } {
  const now = new Date();
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0));
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 1);

  const dateLabel = start.toISOString().slice(0, 10);

  return { start, end, dateLabel };
}

function isAuthorized(request: NextRequest, manual: boolean): boolean {
  if (manual) {
    return Boolean(getAccessFromCookieStore(request.cookies));
  }

  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return false;
  }

  const authHeader = request.headers.get("authorization");
  const queryKey = request.nextUrl.searchParams.get("key");

  return authHeader === `Bearer ${secret}` || queryKey === secret;
}

async function runDailyDigest(request: NextRequest) {
  const manual = request.nextUrl.searchParams.get("manual") === "1";
  if (!isAuthorized(request, manual)) {
    return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  }

  const specificTeamId = request.nextUrl.searchParams.get("teamId");
  const force = manual;

  const { start, end, dateLabel } = getYesterdayWindow();

  const workspaces = specificTeamId
    ? [await getWorkspace(specificTeamId)].filter((workspace): workspace is NonNullable<typeof workspace> => Boolean(workspace))
    : await listWorkspaces();

  if (workspaces.length === 0) {
    return NextResponse.json({ ok: true, message: "No Slack workspaces configured.", results: [] });
  }

  const results: RunResult[] = [];

  for (const workspace of workspaces) {
    try {
      if (!force && (await hasDigestForTeamDate(workspace.teamId, dateLabel))) {
        results.push({
          teamId: workspace.teamId,
          status: "skipped",
          reason: "Digest already generated for this date.",
        });
        continue;
      }

      const messages = await fetchWorkspaceMessagesForWindow({
        accessToken: workspace.accessToken,
        windowStart: start,
        windowEnd: end,
      });

      const digest = await generateDailyDigest({
        workspaceName: workspace.teamName,
        dateLabel,
        messages,
      });

      const channel = workspace.digestChannelId
        ? {
            id: workspace.digestChannelId,
            name: workspace.digestChannelName,
          }
        : await resolveDefaultDigestChannel(workspace.accessToken);

      const posted = await postDigestThread({
        accessToken: workspace.accessToken,
        channelId: channel.id,
        channelName: channel.name,
        dateLabel,
        digest,
      });

      await addDigest({
        teamId: workspace.teamId,
        date: dateLabel,
        summary: digest.summary,
        decisions: digest.decisions,
        blockers: digest.blockers,
        actionItems: digest.actionItems,
        sourceMessageCount: messages.length,
        postedChannelId: channel.id,
        postedChannelName: channel.name,
        postedThreadTs: posted.threadTs,
      });

      results.push({
        teamId: workspace.teamId,
        status: "posted",
        messageCount: messages.length,
        threadTs: posted.threadTs,
      });
    } catch (error) {
      results.push({
        teamId: workspace.teamId,
        status: "failed",
        error: error instanceof Error ? error.message : "Unknown digest error",
      });
    }
  }

  return NextResponse.json({
    ok: true,
    date: dateLabel,
    window: {
      start: start.toISOString(),
      end: end.toISOString(),
    },
    results,
  });
}

export async function GET(request: NextRequest) {
  return runDailyDigest(request);
}

export async function POST(request: NextRequest) {
  return runDailyDigest(request);
}
