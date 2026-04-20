import { NextRequest, NextResponse } from "next/server";

import { runDailySummaries, runDailySummaryForWorkspace } from "@/lib/digest-service";

export const dynamic = "force-dynamic";

function isAuthorized(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return true;
  }

  const header = request.headers.get("authorization");
  if (!header) {
    return false;
  }

  const token = header.replace("Bearer ", "");
  return token === secret;
}

async function handleCronRun(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const url = new URL(request.url);
  const teamId = url.searchParams.get("teamId");

  if (teamId) {
    const result = await runDailySummaryForWorkspace(teamId);
    return NextResponse.json({ mode: "single", result });
  }

  const results = await runDailySummaries();
  return NextResponse.json({ mode: "all", results });
}

export async function GET(request: NextRequest) {
  return handleCronRun(request);
}

export async function POST(request: NextRequest) {
  return handleCronRun(request);
}
