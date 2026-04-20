import crypto from "node:crypto";

import { NextRequest, NextResponse } from "next/server";

import { upsertWorkspace } from "@/lib/database";
import {
  buildSlackOAuthUrl,
  exchangeOAuthCode,
  resolveChannelIdByName
} from "@/lib/slack-client";

const OAUTH_COOKIE = "slack_oauth_state";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const start = url.searchParams.get("start");

  if (start === "1") {
    const state = crypto.randomUUID();
    const response = NextResponse.redirect(buildSlackOAuthUrl(state));

    response.cookies.set(OAUTH_COOKIE, state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 10 * 60,
      path: "/"
    });

    return response;
  }

  const error = url.searchParams.get("error");
  if (error) {
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/?slackError=${encodeURIComponent(error)}`
    );
  }

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const expectedState = request.cookies.get(OAUTH_COOKIE)?.value;

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.json(
      { error: "Invalid Slack OAuth callback state." },
      { status: 400 }
    );
  }

  try {
    const oauth = await exchangeOAuthCode(code);
    const summaryChannelId = await resolveChannelIdByName(oauth.accessToken, "general").catch(
      () => ""
    );

    await upsertWorkspace({
      teamId: oauth.teamId,
      teamName: oauth.teamName,
      teamDomain: oauth.teamDomain,
      accessToken: oauth.accessToken,
      botUserId: oauth.botUserId,
      summaryChannelId
    });

    const redirectTo = new URL("/pricing", request.url);
    redirectTo.searchParams.set("teamId", oauth.teamId);
    redirectTo.searchParams.set("teamName", oauth.teamName);

    const response = NextResponse.redirect(redirectTo);
    response.cookies.delete(OAUTH_COOKIE);
    return response;
  } catch (oauthError) {
    const message =
      oauthError instanceof Error ? oauthError.message : "Failed to connect Slack workspace.";

    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/pricing?slackError=${encodeURIComponent(message)}`
    );
  }
}
