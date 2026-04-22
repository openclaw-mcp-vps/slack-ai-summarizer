import { randomBytes } from "node:crypto";

import { NextRequest, NextResponse } from "next/server";

import { getAccessFromCookieStore } from "@/lib/paywall";
import { buildSlackAuthUrl, exchangeCodeForAccessToken, resolveDefaultDigestChannel } from "@/lib/slack";
import { upsertWorkspace } from "@/lib/database";

export const runtime = "nodejs";

const STATE_COOKIE = "slack_oauth_state";

function getRedirectUri(request: NextRequest): string {
  return process.env.SLACK_REDIRECT_URI || `${request.nextUrl.origin}/api/auth/slack`;
}

function redirectWithError(request: NextRequest, message: string) {
  const url = new URL("/dashboard", request.url);
  url.searchParams.set("error", message);
  return NextResponse.redirect(url);
}

export async function GET(request: NextRequest) {
  const access = getAccessFromCookieStore(request.cookies);
  if (!access) {
    return NextResponse.redirect(new URL("/unlock", request.url));
  }

  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const error = request.nextUrl.searchParams.get("error");

  if (!code) {
    if (error) {
      return redirectWithError(request, `slack_oauth_${error}`);
    }

    const oauthState = randomBytes(18).toString("hex");
    const authUrl = buildSlackAuthUrl({
      state: oauthState,
      redirectUri: getRedirectUri(request),
    });

    const response = NextResponse.redirect(authUrl);
    response.cookies.set(STATE_COOKIE, oauthState, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 10,
    });

    return response;
  }

  const expectedState = request.cookies.get(STATE_COOKIE)?.value;
  if (!state || !expectedState || state !== expectedState) {
    return redirectWithError(request, "slack_state_mismatch");
  }

  try {
    const oauth = await exchangeCodeForAccessToken({
      code,
      redirectUri: getRedirectUri(request),
    });

    const digestChannel = await resolveDefaultDigestChannel(oauth.accessToken);

    await upsertWorkspace({
      teamId: oauth.teamId,
      teamName: oauth.teamName,
      accessToken: oauth.accessToken,
      botUserId: oauth.botUserId,
      scope: oauth.scope,
      digestChannelId: digestChannel.id,
      digestChannelName: digestChannel.name,
      installedAt: new Date().toISOString(),
      billingEmail: access.email,
    });

    const response = NextResponse.redirect(new URL("/dashboard?slack=connected", request.url));
    response.cookies.set(STATE_COOKIE, "", { path: "/", maxAge: 0 });
    response.cookies.set("active_team_id", oauth.teamId, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 30,
    });

    return response;
  } catch (oauthError) {
    const message = oauthError instanceof Error ? oauthError.message : "slack_oauth_failed";
    return redirectWithError(request, message);
  }
}
