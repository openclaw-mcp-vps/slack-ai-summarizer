import { NextRequest, NextResponse } from "next/server";

import { isWorkspacePaid } from "@/lib/database";
import {
  createAccessCookieValue,
  getAccessCookieName
} from "@/lib/paywall";

export async function POST(request: NextRequest) {
  const body = (await request.json()) as { teamId?: string };

  if (!body.teamId) {
    return NextResponse.json({ error: "teamId is required." }, { status: 400 });
  }

  const paid = await isWorkspacePaid(body.teamId);
  if (!paid) {
    return NextResponse.json(
      {
        error:
          "Payment not found yet. Complete checkout and retry after Lemon Squeezy confirms your order."
      },
      { status: 402 }
    );
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(getAccessCookieName(), createAccessCookieValue(body.teamId), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30,
    path: "/"
  });

  return response;
}
