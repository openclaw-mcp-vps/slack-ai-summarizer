import Link from "next/link";
import { ArrowRight, BadgeCheck, Clock3, ShieldCheck, Zap } from "lucide-react";

import { PricingCard } from "@/components/PricingCard";

const faqs = [
  {
    question: "How does the digest decide what matters?",
    answer:
      "The model receives yesterday's channel transcript with author and channel context. It extracts concrete decisions, owner-tagged action items, and blockers while filtering out casual chatter.",
  },
  {
    question: "Does this require users to change how they write in Slack?",
    answer:
      "No. The summarizer works on existing conversation patterns. Teams get better output if owners and due dates are mentioned clearly, but no template is required.",
  },
  {
    question: "What is posted every morning?",
    answer:
      "At 8:00 AM, the bot creates a thread in #general: a five-bullet executive brief in the parent message, then thread replies for decisions, owner-specific action items, and blockers.",
  },
  {
    question: "Can I run the digest manually?",
    answer:
      "Yes. The dashboard has a one-click manual run for yesterday's digest and stores a history of generated reports.",
  },
];

export default function HomePage() {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-8 lg:px-10">
      <header className="mb-16 flex items-center justify-between">
        <p className="text-sm font-semibold tracking-wide text-[#58a6ff]">Slack AI Summarizer</p>
        <nav className="flex items-center gap-5 text-sm text-[#8b949e]">
          <a href="#problem" className="hover:text-white">
            Problem
          </a>
          <a href="#solution" className="hover:text-white">
            Solution
          </a>
          <a href="#pricing" className="hover:text-white">
            Pricing
          </a>
          <Link href="/unlock" className="rounded-md border border-[#30363d] px-3 py-1.5 text-[#c9d1d9] hover:bg-[#161b22]">
            Unlock
          </Link>
        </nav>
      </header>

      <section className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
        <div className="space-y-6">
          <p className="inline-flex rounded-full border border-[#30363d] bg-[#161b22] px-3 py-1 text-xs font-medium uppercase tracking-wide text-[#8b949e]">
            Daily Slack Distillation For Engineering Leads
          </p>
          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Start every morning with the 5 bullets that actually matter.
          </h1>
          <p className="max-w-2xl text-lg leading-relaxed text-[#8b949e]">
            Slack AI Summarizer scans yesterday&apos;s channel activity, extracts key decisions, groups action items by
            owner, flags blockers, and posts a structured digest thread in <span className="text-white">#general</span>
            {' '}at 8:00 AM.
          </p>
          <div className="flex flex-wrap gap-3">
            <a
              href={process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK!}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-md bg-[#238636] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#2ea043]"
            >
              Start For $15/mo
              <ArrowRight className="h-4 w-4" />
            </a>
            <Link
              href="/unlock"
              className="inline-flex items-center rounded-md border border-[#30363d] px-5 py-3 text-sm font-medium text-[#c9d1d9] hover:bg-[#161b22]"
            >
              I already purchased
            </Link>
          </div>
          <div className="grid gap-3 text-sm text-[#8b949e] sm:grid-cols-3">
            <div className="rounded-lg border border-[#30363d] bg-[#161b22]/80 p-3">
              <p className="font-semibold text-white">500+ msgs/day</p>
              <p>Compressed to one digest thread</p>
            </div>
            <div className="rounded-lg border border-[#30363d] bg-[#161b22]/80 p-3">
              <p className="font-semibold text-white">45 min saved</p>
              <p>Per lead every morning</p>
            </div>
            <div className="rounded-lg border border-[#30363d] bg-[#161b22]/80 p-3">
              <p className="font-semibold text-white">8:00 AM post</p>
              <p>Consistent daily delivery</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#30363d] bg-[#161b22]/70 p-5 shadow-xl shadow-black/30">
          <p className="mb-3 text-xs uppercase tracking-wide text-[#8b949e]">Example digest thread</p>
          <div className="space-y-3 rounded-xl border border-[#30363d] bg-[#0d1117] p-4 text-sm">
            <p className="font-semibold text-white">Daily Digest (Apr 21)</p>
            <p>• API gateway cutover approved for Wednesday release window.</p>
            <p>• Mobile crash hotfix passed QA and is queued for App Store submit.</p>
            <p>• Infra cost spike traced to image-processing workers running without autoscaling caps.</p>
            <p>• Customer onboarding pilot unblocked after SSO role mapping patch merged.</p>
            <p>• Security review requires one additional audit log endpoint before sign-off.</p>
          </div>
          <div className="mt-4 space-y-2 text-xs text-[#8b949e]">
            <p>
              <span className="text-white">Thread reply 1:</span> decisions
            </p>
            <p>
              <span className="text-white">Thread reply 2:</span> action items grouped by owner
            </p>
            <p>
              <span className="text-white">Thread reply 3:</span> blockers raised
            </p>
          </div>
        </div>
      </section>

      <section id="problem" className="mt-24 grid gap-6 lg:grid-cols-3">
        <article className="rounded-xl border border-[#30363d] bg-[#161b22]/70 p-6">
          <Clock3 className="mb-4 h-5 w-5 text-[#58a6ff]" />
          <h2 className="mb-2 text-xl font-semibold text-white">Signal is buried</h2>
          <p className="text-sm leading-relaxed text-[#8b949e]">
            Remote teams generate hundreds of Slack messages across channels. Critical decisions disappear inside long
            threads and context switching burns leadership time.
          </p>
        </article>
        <article className="rounded-xl border border-[#30363d] bg-[#161b22]/70 p-6">
          <Zap className="mb-4 h-5 w-5 text-[#2ea043]" />
          <h2 className="mb-2 text-xl font-semibold text-white">Standups miss blockers</h2>
          <p className="text-sm leading-relaxed text-[#8b949e]">
            Blockers get mentioned inline and then forgotten. Teams lose a full day waiting because nobody had a
            single source of unresolved issues and owners.
          </p>
        </article>
        <article className="rounded-xl border border-[#30363d] bg-[#161b22]/70 p-6">
          <ShieldCheck className="mb-4 h-5 w-5 text-[#f2cc60]" />
          <h2 className="mb-2 text-xl font-semibold text-white">Leads need receipts</h2>
          <p className="text-sm leading-relaxed text-[#8b949e]">
            Summaries without evidence are risky. This workflow keeps the source channels and timestamps in the same
            thread so teams can validate what was distilled.
          </p>
        </article>
      </section>

      <section id="solution" className="mt-24 rounded-2xl border border-[#30363d] bg-[#161b22]/75 p-8">
        <h2 className="text-3xl font-bold text-white">What you get after connecting Slack</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <div className="rounded-lg border border-[#30363d] bg-[#0d1117] p-5">
            <BadgeCheck className="mb-3 h-5 w-5 text-[#58a6ff]" />
            <h3 className="mb-2 text-lg font-semibold text-white">Automatic daily digest thread</h3>
            <p className="text-sm text-[#8b949e]">
              The app pulls yesterday&apos;s channel history and posts at 8:00 AM in #general, so the first thing your
              team sees is aligned context.
            </p>
          </div>
          <div className="rounded-lg border border-[#30363d] bg-[#0d1117] p-5">
            <BadgeCheck className="mb-3 h-5 w-5 text-[#2ea043]" />
            <h3 className="mb-2 text-lg font-semibold text-white">Actions grouped by owner</h3>
            <p className="text-sm text-[#8b949e]">
              Action items are organized per person, making follow-up explicit and reducing project drift across
              distributed teams.
            </p>
          </div>
          <div className="rounded-lg border border-[#30363d] bg-[#0d1117] p-5">
            <BadgeCheck className="mb-3 h-5 w-5 text-[#f2cc60]" />
            <h3 className="mb-2 text-lg font-semibold text-white">Blockers surfaced early</h3>
            <p className="text-sm text-[#8b949e]">
              The digest includes blockers that were raised in-thread so managers can reassign support before standup.
            </p>
          </div>
          <div className="rounded-lg border border-[#30363d] bg-[#0d1117] p-5">
            <BadgeCheck className="mb-3 h-5 w-5 text-[#d29922]" />
            <h3 className="mb-2 text-lg font-semibold text-white">Manual reruns from dashboard</h3>
            <p className="text-sm text-[#8b949e]">
              Need an updated readout before planning? Trigger yesterday&apos;s digest on demand from your private
              dashboard.
            </p>
          </div>
        </div>
      </section>

      <section id="pricing" className="mt-24 space-y-6">
        <h2 className="text-center text-3xl font-bold text-white">Straightforward pricing</h2>
        <p className="mx-auto max-w-2xl text-center text-[#8b949e]">
          One workspace plan for engineering teams with 10-50 people. Fixed monthly pricing, immediate ROI in daily
          leadership time.
        </p>
        <PricingCard />
      </section>

      <section className="mt-24">
        <h2 className="mb-6 text-3xl font-bold text-white">FAQ</h2>
        <div className="space-y-4">
          {faqs.map((item) => (
            <article key={item.question} className="rounded-lg border border-[#30363d] bg-[#161b22]/70 p-5">
              <h3 className="mb-2 text-lg font-semibold text-white">{item.question}</h3>
              <p className="text-sm leading-relaxed text-[#8b949e]">{item.answer}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
