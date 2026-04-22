import { NextRequest, NextResponse } from "next/server";

import { hasPaidEmail, setWorkspaceBillingEmail } from "@/lib/database";
import { ACCESS_COOKIE_NAME, cookieExpiryDate, createAccessCookieValue } from "@/lib/paywall";

export const runtime = "nodejs";

type ClaimRequest = {
  email?: string;
  workspaceTeamId?: string;
};

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as ClaimRequest;
  const email = body.email?.trim().toLowerCase();

  if (!email) {
    return NextResponse.json({ ok: false, message: "Email is required." }, { status: 400 });
  }

  const paid = await hasPaidEmail(email);
  if (!paid) {
    return NextResponse.json(
      {
        ok: false,
        message:
          "No paid Stripe checkout found for this email yet. If you just paid, wait a few seconds and try again.",
      },
      { status: 403 },
    );
  }

  if (body.workspaceTeamId) {
    await setWorkspaceBillingEmail(body.workspaceTeamId, email);
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(ACCESS_COOKIE_NAME, createAccessCookieValue(email), {
    path: "/",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires: cookieExpiryDate(),
  });

  return response;
}
