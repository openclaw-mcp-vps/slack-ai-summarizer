import { Link2, RefreshCw } from "lucide-react";

import type { SlackWorkspace } from "@/lib/database";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type SlackConnectProps = {
  workspace: SlackWorkspace | null;
};

export function SlackConnect({ workspace }: SlackConnectProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Link2 className="h-5 w-5 text-[#58a6ff]" />
          Slack Workspace
        </CardTitle>
        <CardDescription>
          Connect your workspace so the summarizer can read yesterday&apos;s messages and post digest threads.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {workspace ? (
          <div className="space-y-2 rounded-md border border-[#30363d] bg-[#0d1117] p-4 text-sm">
            <p>
              Connected team: <span className="font-semibold text-white">{workspace.teamName}</span>
            </p>
            <p>
              Digest channel: <span className="font-semibold text-white">#{workspace.digestChannelName}</span>
            </p>
            <p className="text-[#8b949e]">Installed on {new Date(workspace.installedAt).toLocaleString()}</p>
          </div>
        ) : (
          <p className="text-sm text-[#8b949e]">
            No Slack workspace connected yet. Connect now and your first digest can run immediately.
          </p>
        )}

        <a
          href="/api/auth/slack"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#1f6feb] px-4 text-sm font-medium text-white transition hover:bg-[#388bfd]"
        >
          <RefreshCw className="h-4 w-4" />
          {workspace ? "Reconnect Slack" : "Connect Slack"}
        </a>
      </CardContent>
    </Card>
  );
}
