import { createHmac, timingSafeEqual } from "node:crypto";

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);

  if (a.length !== b.length) {
    return false;
  }

  return timingSafeEqual(a, b);
}

export function verifyStripeWebhookSignature(params: {
  payload: string;
  signatureHeader: string | null;
  secret: string;
  toleranceSeconds?: number;
}): boolean {
  const { payload, signatureHeader, secret, toleranceSeconds = 300 } = params;

  if (!signatureHeader) {
    return false;
  }

  const entries = signatureHeader.split(",").reduce<Record<string, string[]>>((map, item) => {
    const [key, value] = item.split("=");
    if (!key || !value) {
      return map;
    }

    if (!map[key]) {
      map[key] = [];
    }

    map[key].push(value);
    return map;
  }, {});

  const timestamp = entries.t?.[0];
  const signatures = entries.v1 ?? [];

  if (!timestamp || signatures.length === 0) {
    return false;
  }

  const timestampSeconds = Number(timestamp);
  if (Number.isNaN(timestampSeconds)) {
    return false;
  }

  const ageSeconds = Math.abs(Math.floor(Date.now() / 1000) - timestampSeconds);
  if (ageSeconds > toleranceSeconds) {
    return false;
  }

  const signedPayload = `${timestamp}.${payload}`;
  const expected = createHmac("sha256", secret).update(signedPayload, "utf8").digest("hex");

  return signatures.some((signature) => safeEqual(signature, expected));
}
