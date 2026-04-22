import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { DigestRunner } from "@/components/DigestRunner";
import { SlackConnect } from "@/components/SlackConnect";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ACCESS_COOKIE_NAME, verifyAccessCookieValue } from "@/lib/paywall";
import { listDigestsByTeam, listWorkspaces } from "@/lib/database";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const accessValue = cookieStore.get(ACCESS_COOKIE_NAME)?.value;
  const access = verifyAccessCookieValue(accessValue);

  if (!access) {
    redirect("/unlock");
  }

  const allWorkspaces = await listWorkspaces();
  const preferredTeamId = cookieStore.get("active_team_id")?.value;
  const activeWorkspace =
    (preferredTeamId && allWorkspaces.find((workspace) => workspace.teamId === preferredTeamId)) ||
    allWorkspaces[0] ||
    null;

  const digests = activeWorkspace ? await listDigestsByTeam(activeWorkspace.teamId, 10) : [];

  return (
    <main className="mx-auto max-w-5xl px-4 pb-16 pt-8 sm:px-8">
      <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">Workspace Dashboard</h1>
          <p className="mt-2 text-sm text-[#8b949e]">
            Access granted for <span className="text-[#c9d1d9]">{access.email}</span>. Manage your Slack connection
            and run digest jobs.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/" className="text-sm text-[#58a6ff] hover:underline">
            Back to landing
          </Link>
          <form action="/api/auth/logout" method="post">
            <Button type="submit" variant="outline" size="sm">
              Log out
            </Button>
          </form>
        </div>
      </header>

      <section className="grid gap-6 lg:grid-cols-2">
        <SlackConnect workspace={activeWorkspace} />
        <Card>
          <CardHeader>
            <CardTitle>Generate Digest</CardTitle>
            <CardDescription>
              Run yesterday&apos;s digest manually. Scheduled runs should call <code>/api/cron/daily-digest</code> at 8:00 AM.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DigestRunner teamId={activeWorkspace?.teamId} />
          </CardContent>
        </Card>
      </section>

      <section className="mt-8">
        <Card>
          <CardHeader>
            <CardTitle>Recent Digests</CardTitle>
            <CardDescription>Latest generated digest records for the active workspace.</CardDescription>
          </CardHeader>
          <CardContent>
            {digests.length === 0 ? (
              <p className="text-sm text-[#8b949e]">No digest history yet. Connect Slack and run your first digest.</p>
            ) : (
              <div className="space-y-3">
                {digests.map((digest) => (
                  <article
                    key={digest.id}
                    className="rounded-md border border-[#30363d] bg-[#0d1117] p-4 text-sm text-[#c9d1d9]"
                  >
                    <p className="font-semibold text-white">
                      {digest.date} • #{digest.postedChannelName}
                    </p>
                    <p className="text-[#8b949e]">
                      {digest.sourceMessageCount} source messages • Thread TS {digest.postedThreadTs}
                    </p>
                    <ul className="mt-2 space-y-1">
                      {digest.summary.map((line) => (
                        <li key={line}>• {line}</li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
