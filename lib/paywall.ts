import crypto from "node:crypto";

const ACCESS_COOKIE_NAME = "slack_ai_access";

interface CookiePayload {
  teamId: string;
  exp: number;
}

function getSecret() {
  return process.env.PAYWALL_COOKIE_SECRET ?? "development-only-secret";
}

function toBase64Url(input: string) {
  return Buffer.from(input).toString("base64url");
}

function fromBase64Url(input: string) {
  return Buffer.from(input, "base64url").toString("utf8");
}

function sign(input: string) {
  return crypto.createHmac("sha256", getSecret()).update(input).digest("base64url");
}

export function createAccessCookieValue(teamId: string, ttlDays = 30) {
  const payload: CookiePayload = {
    teamId,
    exp: Date.now() + ttlDays * 24 * 60 * 60 * 1000
  };
  const encodedPayload = toBase64Url(JSON.stringify(payload));
  const signature = sign(encodedPayload);
  return `${encodedPayload}.${signature}`;
}

export function readTeamIdFromAccessCookie(rawValue?: string | null) {
  if (!rawValue) {
    return null;
  }

  const [encodedPayload, providedSignature] = rawValue.split(".");
  if (!encodedPayload || !providedSignature) {
    return null;
  }

  const expectedSignature = sign(encodedPayload);
  if (expectedSignature.length !== providedSignature.length) {
    return null;
  }

  const validSignature = crypto.timingSafeEqual(
    Buffer.from(expectedSignature),
    Buffer.from(providedSignature)
  );

  if (!validSignature) {
    return null;
  }

  const parsed = JSON.parse(fromBase64Url(encodedPayload)) as CookiePayload;

  if (!parsed.teamId || parsed.exp <= Date.now()) {
    return null;
  }

  return parsed.teamId;
}

export function getAccessCookieName() {
  return ACCESS_COOKIE_NAME;
}
