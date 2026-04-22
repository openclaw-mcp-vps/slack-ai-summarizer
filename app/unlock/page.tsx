import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { UnlockForm } from "@/components/UnlockForm";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ACCESS_COOKIE_NAME, verifyAccessCookieValue } from "@/lib/paywall";

export const dynamic = "force-dynamic";

export default async function UnlockPage() {
  const cookieStore = await cookies();
  const access = verifyAccessCookieValue(cookieStore.get(ACCESS_COOKIE_NAME)?.value);

  if (access) {
    redirect("/dashboard");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center px-4 sm:px-6">
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Unlock Your Dashboard</CardTitle>
          <CardDescription>
            Use the same billing email from Stripe Checkout. After unlocking, you can connect Slack and start daily
            digests.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <UnlockForm />
          <p className="text-xs text-[#8b949e]">
            Payment not completed yet?{' '}
            <a
              href={process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK!}
              target="_blank"
              rel="noreferrer"
              className="text-[#58a6ff] hover:underline"
            >
              Open Stripe checkout
            </a>
            .
          </p>
          <Link href="/" className="text-xs text-[#8b949e] hover:text-white">
            Back to landing page
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}
