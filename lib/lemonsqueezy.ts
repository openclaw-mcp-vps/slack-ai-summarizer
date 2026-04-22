export const BILLING_STRATEGY = "stripe-payment-link" as const;

export function getHostedCheckoutUrl() {
  return process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK ?? "";
}
