import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";

import { getLatestDigest, getWorkspace, isWorkspacePaid } from "@/lib/database";
import { getAccessCookieName, readTeamIdFromAccessCookie } from "@/lib/paywall";
import { SlackConnectButton } from "@/components/slack-connect-button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Dashboard | Slack AI Summarizer",
  description:
    "Workspace dashboard for Slack AI Summarizer with subscription status and the latest AI digest output."
};

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const accessCookie = cookieStore.get(getAccessCookieName())?.value;
  const teamId = readTeamIdFromAccessCookie(accessCookie);

  if (!teamId) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col px-6 pb-16 pt-10 sm:px-8">
        <header>
          <Link className="text-sm font-medium text-slate-300 hover:text-white" href="/">
            ← Back to home
          </Link>
        </header>
        <Card className="mt-10">
          <CardHeader>
            <CardTitle>Dashboard is locked</CardTitle>
            <CardDescription>
              Complete checkout and verify payment to access workspace summaries.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-slate-300">
            <p>
              This paywall uses a signed cookie issued after Lemon Squeezy confirms an active
              subscription for your Slack workspace.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <SlackConnectButton className="w-full justify-center sm:w-auto" />
              <Link
                className="inline-flex items-center justify-center rounded-md border border-slate-700 bg-slate-900/70 px-4 py-2.5 font-semibold text-slate-100 hover:bg-slate-800"
                href="/pricing"
              >
                Go to pricing
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
    );
  }

  const [workspace, paid, latestDigest] = await Promise.all([
    getWorkspace(teamId),
    isWorkspacePaid(teamId),
    getLatestDigest(teamId)
  ]);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-6 pb-16 pt-10 sm:px-8">
      <header className="flex items-center justify-between">
        <Link className="text-sm font-medium text-slate-300 hover:text-white" href="/">
          ← Home
        </Link>
        <Link className="text-sm font-medium text-slate-300 hover:text-white" href="/pricing">
          Billing
        </Link>
      </header>

      <section className="mt-8 grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Workspace</CardTitle>
            <CardDescription>Slack installation and delivery target.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-slate-300">
            <p>
              <span className="text-slate-500">Team:</span> {workspace?.teamName ?? "Unknown"} ({teamId})
            </p>
            <p>
              <span className="text-slate-500">Digest channel:</span> #general
            </p>
            <p>
              <span className="text-slate-500">Schedule:</span> 8:00 AM daily cron run
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Subscription</CardTitle>
            <CardDescription>Billing state from Lemon Squeezy webhook events.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-slate-300">
            <p>
              <span className="text-slate-500">Status:</span> {paid ? "Active" : "Inactive"}
            </p>
            <p>
              <span className="text-slate-500">Price:</span> $15 per workspace/month
            </p>
            <Link
              className="inline-flex items-center rounded-md border border-slate-700 bg-slate-900/70 px-3 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-800"
              href="/pricing"
            >
              Manage access
            </Link>
          </CardContent>
        </Card>
      </section>

      <section className="mt-6">
        <Card>
          <CardHeader>
            <CardTitle>Latest digest output</CardTitle>
            <CardDescription>
              The most recent AI summary posted to Slack for this workspace.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!latestDigest ? (
              <p className="text-sm text-slate-300">
                No digest has been posted yet. Ensure your cron trigger calls
                <code className="mx-1 rounded bg-slate-900 px-1 py-0.5 text-xs">/api/cron/daily-summary</code>
                with your configured authorization header.
              </p>
            ) : (
              <div className="space-y-4 text-sm text-slate-300">
                <p>
                  <span className="text-slate-500">Date:</span> {latestDigest.date}
                </p>
                <p>
                  <span className="text-slate-500">Headline:</span> {latestDigest.headline}
                </p>

                <div>
                  <p className="font-semibold text-slate-100">Decisions</p>
                  <ul className="mt-2 space-y-1">
                    {latestDigest.decisions.length === 0 ? (
                      <li>- None captured.</li>
                    ) : (
                      latestDigest.decisions.map((item) => <li key={item}>- {item}</li>)
                    )}
                  </ul>
                </div>

                <div>
                  <p className="font-semibold text-slate-100">Action items</p>
                  <ul className="mt-2 space-y-1">
                    {latestDigest.actionItems.length === 0 ? (
                      <li>- None captured.</li>
                    ) : (
                      latestDigest.actionItems.map((item) => (
                        <li key={`${item.owner}-${item.task}`}>
                          - {item.owner}: {item.task}
                          {item.due ? ` (due ${item.due})` : ""}
                        </li>
                      ))
                    )}
                  </ul>
                </div>

                <div>
                  <p className="font-semibold text-slate-100">Blockers</p>
                  <ul className="mt-2 space-y-1">
                    {latestDigest.blockers.length === 0 ? (
                      <li>- None captured.</li>
                    ) : (
                      latestDigest.blockers.map((item) => <li key={item}>- {item}</li>)
                    )}
                  </ul>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
