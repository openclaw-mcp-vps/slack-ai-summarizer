import { createHmac, timingSafeEqual } from "node:crypto";

export const ACCESS_COOKIE_NAME = "slack_digest_access";
const ACCESS_COOKIE_TTL_SECONDS = 60 * 60 * 24 * 30;

type AccessTokenPayload = {
  email: string;
  exp: number;
};

function base64UrlEncode(input: string): string {
  return Buffer.from(input, "utf8").toString("base64url");
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, "base64url").toString("utf8");
}

function getCookieSecret(): string {
  return (
    process.env.ACCESS_COOKIE_SECRET ||
    process.env.STRIPE_WEBHOOK_SECRET ||
    "local-dev-secret-change-me"
  );
}

function signPayload(payload: string): string {
  return createHmac("sha256", getCookieSecret()).update(payload).digest("base64url");
}

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);

  if (a.length !== b.length) {
    return false;
  }

  return timingSafeEqual(a, b);
}

export function createAccessCookieValue(email: string): string {
  const payload: AccessTokenPayload = {
    email: email.trim().toLowerCase(),
    exp: Math.floor(Date.now() / 1000) + ACCESS_COOKIE_TTL_SECONDS,
  };

  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signature = signPayload(encodedPayload);

  return `${encodedPayload}.${signature}`;
}

export function verifyAccessCookieValue(value?: string | null): AccessTokenPayload | null {
  if (!value || !value.includes(".")) {
    return null;
  }

  const [payloadPart, signaturePart] = value.split(".");

  if (!payloadPart || !signaturePart) {
    return null;
  }

  const expectedSignature = signPayload(payloadPart);

  if (!safeEqual(signaturePart, expectedSignature)) {
    return null;
  }

  try {
    const payload = JSON.parse(base64UrlDecode(payloadPart)) as AccessTokenPayload;
    const now = Math.floor(Date.now() / 1000);

    if (!payload.email || payload.exp <= now) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

type CookieStoreLike = {
  get(name: string): { value: string } | undefined;
};

export function getAccessFromCookieStore(cookies: CookieStoreLike): AccessTokenPayload | null {
  const value = cookies.get(ACCESS_COOKIE_NAME)?.value;
  return verifyAccessCookieValue(value);
}

export function cookieExpiryDate() {
  return new Date(Date.now() + ACCESS_COOKIE_TTL_SECONDS * 1000);
}
