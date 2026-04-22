import { NextRequest, NextResponse } from "next/server";

import { ACCESS_COOKIE_NAME } from "@/lib/paywall";

export async function POST(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/", request.url));
  response.cookies.set(ACCESS_COOKIE_NAME, "", {
    path: "/",
    maxAge: 0,
  });
  response.cookies.set("active_team_id", "", {
    path: "/",
    maxAge: 0,
  });

  return response;
}
