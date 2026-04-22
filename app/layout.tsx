import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Slack AI Summarizer | Daily Decisions + Action Items Digest",
    template: "%s | Slack AI Summarizer",
  },
  description:
    "Slack AI Summarizer posts a daily 8am digest in #general with key decisions, owner-specific action items, and blockers from yesterday's channel activity.",
  keywords: [
    "slack digest",
    "engineering management",
    "ai summarizer",
    "remote team productivity",
    "daily standup automation",
  ],
  openGraph: {
    title: "Slack AI Summarizer",
    description:
      "Read yesterday's 500+ Slack messages in a five-bullet brief with decisions, action items, and blockers.",
    type: "website",
    url: siteUrl,
    siteName: "Slack AI Summarizer",
  },
  twitter: {
    card: "summary_large_image",
    title: "Slack AI Summarizer",
    description:
      "Automatic Slack daily digest for engineering teams: decisions, action items by owner, blockers.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
