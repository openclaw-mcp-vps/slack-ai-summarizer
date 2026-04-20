import { listPaidWorkspaces, saveDigest } from "@/lib/database";
import { summarizeChannelActivity } from "@/lib/openai-client";
import {
  fetchChannelMessages,
  postDigestThread,
  resolveChannelIdByName
} from "@/lib/slack-client";

export interface DigestRunResult {
  teamId: string;
  ok: boolean;
  reason?: string;
  postedThreadTs?: string;
  processedMessages?: number;
}

function getYesterdayWindowUtc() {
  const now = new Date();
  const yesterdayStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 1, 0, 0, 0)
  );
  const yesterdayEnd = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 1, 23, 59, 59)
  );

  return {
    start: yesterdayStart,
    end: yesterdayEnd,
    label: yesterdayStart.toISOString().slice(0, 10)
  };
}

export async function runDailySummaryForWorkspace(teamId: string) {
  const paidWorkspaces = await listPaidWorkspaces();
  const workspace = paidWorkspaces.find((entry) => entry.teamId === teamId);

  if (!workspace) {
    return {
      teamId,
      ok: false,
      reason: "Workspace is not active on a paid subscription."
    } satisfies DigestRunResult;
  }

  const window = getYesterdayWindowUtc();

  const channelId =
    workspace.summaryChannelId &&
    (workspace.summaryChannelId.startsWith("C") ||
      workspace.summaryChannelId.startsWith("G"))
      ? workspace.summaryChannelId
      : await resolveChannelIdByName(workspace.accessToken, "general");

  const messages = await fetchChannelMessages(
    workspace.accessToken,
    channelId,
    Math.floor(window.start.getTime() / 1000),
    Math.floor(window.end.getTime() / 1000)
  );

  const summary = await summarizeChannelActivity({
    messages,
    dateLabel: window.label,
    channelName: "general"
  });

  const threadTs = await postDigestThread({
    accessToken: workspace.accessToken,
    channelId,
    dateLabel: window.label,
    summary,
    sourceMessageCount: messages.length
  });

  await saveDigest({
    teamId: workspace.teamId,
    date: window.label,
    sourceMessageCount: messages.length,
    postedChannelId: channelId,
    postedThreadTs: threadTs,
    headline: summary.headline,
    decisions: summary.decisions,
    blockers: summary.blockers,
    actionItems: summary.actionItems
  });

  return {
    teamId,
    ok: true,
    postedThreadTs: threadTs,
    processedMessages: messages.length
  } satisfies DigestRunResult;
}

export async function runDailySummaries() {
  const paidWorkspaces = await listPaidWorkspaces();
  const results: DigestRunResult[] = [];

  for (const workspace of paidWorkspaces) {
    try {
      const result = await runDailySummaryForWorkspace(workspace.teamId);
      results.push(result);
    } catch (error) {
      results.push({
        teamId: workspace.teamId,
        ok: false,
        reason: error instanceof Error ? error.message : "Unknown error"
      });
    }
  }

  return results;
}
