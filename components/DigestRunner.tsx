"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";

type DigestRunnerProps = {
  teamId?: string;
};

type DigestResponse = {
  ok: boolean;
  message?: string;
  results?: Array<{
    teamId: string;
    status: string;
    messageCount?: number;
    threadTs?: string;
    error?: string;
  }>;
};

export function DigestRunner({ teamId }: DigestRunnerProps) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DigestResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const endpoint = useMemo(() => {
    const params = new URLSearchParams({ manual: "1" });
    if (teamId) {
      params.set("teamId", teamId);
    }

    return `/api/cron/daily-digest?${params.toString()}`;
  }, [teamId]);

  async function runDigest() {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(endpoint, { method: "POST" });
      const body = (await response.json()) as DigestResponse;
      if (!response.ok) {
        throw new Error(body.message || "Digest run failed");
      }

      setResult(body);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown digest error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <Button onClick={runDigest} disabled={loading || !teamId}>
        {loading ? "Generating digest..." : "Run Yesterday Digest Now"}
      </Button>
      {!teamId ? (
        <p className="text-sm text-[#8b949e]">Connect Slack before running a digest.</p>
      ) : null}
      {error ? <p className="text-sm text-[#f85149]">{error}</p> : null}
      {result?.results?.length ? (
        <div className="rounded-md border border-[#30363d] bg-[#0d1117] p-4 text-sm text-[#c9d1d9]">
          {result.results.map((row) => (
            <p key={`${row.teamId}-${row.status}`}>
              {row.teamId}: {row.status}
              {typeof row.messageCount === "number" ? ` from ${row.messageCount} messages` : ""}
              {row.error ? ` (${row.error})` : ""}
            </p>
          ))}
        </div>
      ) : null}
    </div>
  );
}
