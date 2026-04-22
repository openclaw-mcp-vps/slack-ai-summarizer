import Link from "next/link";
import { CheckCircle2 } from "lucide-react";

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

const features = [
  "8:00 AM local digest posted in #general every weekday",
  "Five-bullet executive summary of high-signal updates",
  "Action items grouped by owner with due date hints",
  "Blocker tracking from channel conversations",
  "One-click dashboard with manual rerun and history",
];

export function PricingCard() {
  return (
    <Card className="mx-auto w-full max-w-xl border-[#2f81f7]/40 bg-gradient-to-b from-[#161b22] to-[#0d1117]">
      <CardHeader>
        <CardTitle className="text-2xl">$15 / workspace / month</CardTitle>
        <CardDescription>
          Built for engineering managers who need signal fast, not another analytics dashboard.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="space-y-3">
          {features.map((feature) => (
            <li key={feature} className="flex items-start gap-2 text-sm text-[#c9d1d9]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 text-[#2ea043]" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </CardContent>
      <CardFooter className="flex flex-col items-start gap-3">
        <a
          className="inline-flex h-11 w-full items-center justify-center rounded-md bg-[#238636] px-6 text-sm font-semibold text-white transition hover:bg-[#2ea043]"
          href={process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK!}
          target="_blank"
          rel="noreferrer"
        >
          Buy With Stripe Checkout
        </a>
        <p className="text-xs text-[#8b949e]">
          After checkout, open the unlock page and use the same billing email to activate your dashboard.
        </p>
        <Link className="text-sm text-[#58a6ff] hover:underline" href="/unlock">
          Already paid? Unlock access
        </Link>
      </CardFooter>
    </Card>
  );
}
