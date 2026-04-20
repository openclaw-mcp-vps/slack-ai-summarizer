import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  MessageSquareText,
  ShieldCheck,
  Target,
  Users
} from "lucide-react";

import { SlackConnectButton } from "@/components/slack-connect-button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card";

const faqs = [
  {
    question: "How does the summary stay accurate?",
    answer:
      "The digest is generated directly from the previous day's channel messages, then formatted into decisions, owner-tagged action items, and blockers. You always see the source channel and message count analyzed."
  },
  {
    question: "What channel gets the digest?",
    answer:
      "By default it posts to #general as a thread at 8:00 AM every morning. You can change the summary channel later if needed."
  },
  {
    question: "Do we need users to change how they work in Slack?",
    answer:
      "No process change required. Your team keeps chatting normally; the app condenses what already happened into a manager brief."
  },
  {
    question: "How quickly can a team start seeing value?",
    answer:
      "Most teams are live in under 5 minutes: connect Slack, complete checkout, and the next 8:00 AM digest appears automatically."
  }
];

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-6 pb-20 pt-10 sm:px-8 lg:px-12">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3 text-sm font-medium text-slate-300">
          <div className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          Slack AI Summarizer
        </div>
        <Link
          className="text-sm font-medium text-slate-300 transition-colors hover:text-white"
          href="/pricing"
        >
          Pricing
        </Link>
      </header>

      <section className="mt-14 grid items-start gap-10 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-6">
          <Badge className="border-sky-500/40 bg-sky-500/15 text-sky-200">
            Daily Slack digest for engineering managers
          </Badge>
          <h1 className="text-4xl leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
            Skip 500-message catchups.
            <br />
            Read 5 bullets at 8:00 AM.
          </h1>
          <p className="max-w-2xl text-base text-slate-300 sm:text-lg">
            Slack AI Summarizer scans yesterday's channel activity and posts a manager-ready thread in
            #general with key decisions, owner-by-owner action items, and blockers raised. Teams recover
            45+ minutes every morning.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <SlackConnectButton label="Connect Slack and Start" />
            <Link
              className="inline-flex items-center justify-center rounded-md border border-slate-700 bg-slate-900/70 px-4 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:bg-slate-800"
              href="/dashboard"
            >
              Open Dashboard
            </Link>
          </div>
        </div>

        <Card className="overflow-hidden border-slate-700/80 bg-slate-900/65">
          <CardHeader>
            <CardTitle>Yesterday at a glance</CardTitle>
            <CardDescription>Posted automatically as a thread in #general at 8:00 AM.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-slate-200">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <p className="font-semibold text-slate-100">Key decisions</p>
              <ul className="mt-2 space-y-2 text-slate-300">
                <li>- Deploy freeze starts Thursday to stabilize incident alerts.</li>
                <li>- Mobile push reliability fix promoted from beta to production.</li>
              </ul>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <p className="font-semibold text-slate-100">Action items by owner</p>
              <ul className="mt-2 space-y-2 text-slate-300">
                <li>- Priya: finalize on-call handoff template before standup.</li>
                <li>- Marco: run query plan audit for checkout latency spike.</li>
              </ul>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <p className="font-semibold text-slate-100">Blockers raised</p>
              <ul className="mt-2 space-y-2 text-slate-300">
                <li>- CI queue saturation delaying backend merges by ~2 hours.</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="mt-16 grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <MessageSquareText className="h-4 w-4 text-sky-300" />
              The problem
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-slate-300">
            Managers in remote teams lose focus scanning high-volume threads just to find what changed,
            who owns what, and where work is blocked.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Target className="h-4 w-4 text-teal-300" />
              The solution
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-slate-300">
            One daily AI digest thread: decisions, concrete owner-tagged next steps, blockers. Read in
            under two minutes before standup.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock3 className="h-4 w-4 text-cyan-300" />
              The outcome
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-slate-300">
            Teams reclaim around 45 manager minutes each morning and reduce missed commitments because
            action ownership is explicit.
          </CardContent>
        </Card>
      </section>

      <section className="mt-16 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Users className="h-5 w-5 text-sky-300" />
              Built for 10-50 person remote engineering teams
            </CardTitle>
            <CardDescription>
              Ideal buyer: engineering managers and leads who need faster situational awareness.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-300">
            <p className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
              Summarizes channel activity into an executive-friendly brief.
            </p>
            <p className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
              Extracts owner-level action items so follow-ups are visible.
            </p>
            <p className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
              Surfaces blockers early, before they hit sprint commitments.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <ShieldCheck className="h-5 w-5 text-cyan-300" />
              Pricing
            </CardTitle>
            <CardDescription>Simple workspace pricing with no user-seat math.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-4xl font-bold tracking-tight text-white">$15</p>
              <p className="text-sm text-slate-400">per workspace / month</p>
            </div>
            <Link
              className="inline-flex items-center gap-2 text-sm font-semibold text-sky-300 transition-colors hover:text-sky-200"
              href="/pricing"
            >
              View checkout details
              <ArrowRight className="h-4 w-4" />
            </Link>
          </CardContent>
        </Card>
      </section>

      <section className="mt-16">
        <h2 className="text-2xl font-semibold text-white">FAQ</h2>
        <div className="mt-4 grid gap-4">
          {faqs.map((faq) => (
            <Card key={faq.question}>
              <CardHeader>
                <CardTitle className="text-base">{faq.question}</CardTitle>
              </CardHeader>
              <CardContent className="pt-0 text-sm text-slate-300">{faq.answer}</CardContent>
            </Card>
          ))}
        </div>
      </section>
    </main>
  );
}
