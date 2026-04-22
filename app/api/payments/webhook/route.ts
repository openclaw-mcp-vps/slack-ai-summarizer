import { NextRequest, NextResponse } from "next/server";

import { addPurchase, setWorkspaceBillingEmail } from "@/lib/database";
import { verifyStripeWebhookSignature } from "@/lib/stripe";

export const runtime = "nodejs";

type StripeEvent = {
  id: string;
  type: string;
  data?: {
    object?: Record<string, unknown>;
  };
};

function extractEmail(session: Record<string, unknown>): string | null {
  if (typeof session.customer_email === "string" && session.customer_email.trim()) {
    return session.customer_email.trim().toLowerCase();
  }

  const details = session.customer_details;
  if (details && typeof details === "object" && typeof (details as Record<string, unknown>).email === "string") {
    const value = (details as Record<string, unknown>).email as string;
    return value.trim().toLowerCase();
  }

  return null;
}

function extractWorkspaceTeamId(session: Record<string, unknown>): string | undefined {
  const metadata = session.metadata;
  if (!metadata || typeof metadata !== "object") {
    return undefined;
  }

  const teamId = (metadata as Record<string, unknown>).team_id;
  if (typeof teamId === "string" && teamId.trim()) {
    return teamId.trim();
  }

  return undefined;
}

export async function POST(request: NextRequest) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json(
      { ok: false, message: "STRIPE_WEBHOOK_SECRET is not configured." },
      { status: 500 },
    );
  }

  const payload = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!verifyStripeWebhookSignature({ payload, signatureHeader: signature, secret: webhookSecret })) {
    return NextResponse.json({ ok: false, message: "Invalid Stripe signature." }, { status: 400 });
  }

  let event: StripeEvent;

  try {
    event = JSON.parse(payload) as StripeEvent;
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid JSON payload." }, { status: 400 });
  }

  if (event.type === "checkout.session.completed" && event.data?.object) {
    const session = event.data.object;
    const paymentStatus = typeof session.payment_status === "string" ? session.payment_status : "unknown";

    if (paymentStatus === "paid") {
      const email = extractEmail(session);
      if (email) {
        const workspaceTeamId = extractWorkspaceTeamId(session);
        await addPurchase({
          email,
          stripeEventId: event.id,
          workspaceTeamId,
        });

        if (workspaceTeamId) {
          await setWorkspaceBillingEmail(workspaceTeamId, email);
        }
      }
    }
  }

  return NextResponse.json({ ok: true });
}
