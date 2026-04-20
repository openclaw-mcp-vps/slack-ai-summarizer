import type { Metadata } from "next";
import Link from "next/link";

import { LemonSqueezyCheckoutButton } from "@/components/lemonsqueezy-checkout-button";
import { SlackConnectButton } from "@/components/slack-connect-button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Pricing | Slack AI Summarizer",
  description:
    "Start Slack AI Summarizer for $15 per workspace/month and unlock daily 8am channel digests with decisions, owner action items, and blockers."
};

export default async function PricingPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const teamIdValue = params.teamId;
  const teamNameValue = params.teamName;
  const slackErrorValue = params.slackError;

  const teamId =
    typeof teamIdValue === "string"
      ? teamIdValue
      : Array.isArray(teamIdValue)
        ? teamIdValue[0] ?? ""
        : "";

  const teamName =
    typeof teamNameValue === "string"
      ? teamNameValue
      : Array.isArray(teamNameValue)
        ? teamNameValue[0] ?? "your workspace"
        : "your workspace";

  const slackError =
    typeof slackErrorValue === "string"
      ? slackErrorValue
      : Array.isArray(slackErrorValue)
        ? slackErrorValue[0] ?? ""
        : "";

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col px-6 pb-16 pt-10 sm:px-8 lg:px-10">
      <header className="flex items-center justify-between">
        <Link className="text-sm font-medium text-slate-300 hover:text-white" href="/">
          ← Back to home
        </Link>
        <Link className="text-sm font-medium text-slate-300 hover:text-white" href="/dashboard">
          Dashboard
        </Link>
      </header>

      <section className="mt-10 grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <Card>
          <CardHeader>
            <CardTitle className="text-3xl text-white">One plan. Immediate ROI.</CardTitle>
            <CardDescription>
              Slack AI Summarizer is priced for engineering teams that need fast daily context.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-slate-300">
            <p className="text-5xl font-bold text-white">$15/mo</p>
            <p className="text-sm">Per workspace. Unlimited manager readers. No per-seat complexity.</p>
            <ul className="space-y-2 text-sm">
              <li>- 8:00 AM daily digest thread in #general</li>
              <li>- Key decisions extracted from yesterday's conversations</li>
              <li>- Action items grouped by owner with due notes when mentioned</li>
              <li>- Blockers highlighted before they impact sprint delivery</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Activate Workspace Access</CardTitle>
            <CardDescription>
              {teamId
                ? `Connected workspace: ${teamName} (${teamId})`
                : "Connect Slack first so checkout can bind payment to your workspace."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {!teamId ? (
              <div className="space-y-3">
                <p className="text-sm text-slate-300">
                  Slack authorization has not been completed for this browser session.
                </p>
                <SlackConnectButton className="w-full justify-center" />
              </div>
            ) : (
              <LemonSqueezyCheckoutButton teamId={teamId} teamName={teamName} />
            )}

            {slackError ? (
              <p className="rounded-md border border-rose-700/70 bg-rose-900/20 p-3 text-sm text-rose-200">
                Slack connection issue: {slackError}
              </p>
            ) : null}
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
