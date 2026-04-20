"use client";

import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";

declare global {
  interface Window {
    createLemonSqueezy?: () => void;
    LemonSqueezy?: {
      Url?: {
        Open?: (url: string) => void;
      };
    };
  }
}

function buildCheckoutUrl(params: {
  productId: string;
  teamId: string;
  teamName: string;
  email: string;
}) {
  const query = new URLSearchParams();
  query.set("embed", "1");
  query.set("checkout[custom][team_id]", params.teamId);
  query.set("checkout[custom][team_name]", params.teamName);
  if (params.email) {
    query.set("checkout[email]", params.email);
    query.set("checkout[custom][email]", params.email);
  }

  return `https://checkout.lemonsqueezy.com/buy/${params.productId}?${query.toString()}`;
}

export function LemonSqueezyCheckoutButton({
  teamId,
  teamName
}: {
  teamId: string;
  teamName: string;
}) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const productId = process.env.NEXT_PUBLIC_LEMON_SQUEEZY_PRODUCT_ID;

  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://app.lemonsqueezy.com/js/lemon.js";
    script.defer = true;
    script.onload = () => {
      if (window.createLemonSqueezy) {
        window.createLemonSqueezy();
      }
    };
    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script);
    };
  }, []);

  const checkoutUrl = useMemo(() => {
    if (!productId) {
      return null;
    }

    return buildCheckoutUrl({
      productId,
      teamId,
      teamName,
      email
    });
  }, [email, productId, teamId, teamName]);

  const startCheckout = () => {
    if (!checkoutUrl) {
      setStatus("Checkout is unavailable: configure NEXT_PUBLIC_LEMON_SQUEEZY_PRODUCT_ID.");
      return;
    }

    if (window.LemonSqueezy?.Url?.Open) {
      window.LemonSqueezy.Url.Open(checkoutUrl);
      return;
    }

    window.location.href = checkoutUrl;
  };

  const unlockDashboard = async () => {
    setLoading(true);
    setStatus(null);

    try {
      const response = await fetch("/api/lemonsqueezy/verify-access", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ teamId })
      });

      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        setStatus(data.error ?? "Unable to verify payment yet. Try again in a few seconds.");
        return;
      }

      setStatus("Workspace unlocked. Redirecting to dashboard...");
      window.location.href = "/dashboard";
    } catch {
      setStatus("Network error while verifying access. Please retry.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <label className="block text-sm font-medium text-slate-200" htmlFor="billing-email">
        Billing email
      </label>
      <input
        id="billing-email"
        className="w-full rounded-md border border-slate-700 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 outline-none focus:border-sky-400"
        onChange={(event) => setEmail(event.target.value)}
        placeholder="you@company.com"
        type="email"
        value={email}
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button className="sm:flex-1" onClick={startCheckout} type="button">
          Start Checkout ($15/mo)
        </Button>
        <Button
          className="sm:flex-1"
          disabled={loading}
          onClick={unlockDashboard}
          type="button"
          variant="secondary"
        >
          {loading ? "Checking payment..." : "Unlock Dashboard"}
        </Button>
      </div>

      {status ? <p className="text-sm text-slate-300">{status}</p> : null}
    </div>
  );
}
