import type { Metadata } from "next";
import { IBM_Plex_Mono, Space_Grotesk } from "next/font/google";

import "./globals.css";

const headingFont = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-heading"
});

const bodyFont = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-body"
});

const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: "Slack AI Summarizer | Daily Decisions, Action Items, and Blockers",
  description:
    "Slack AI Summarizer posts an 8am digest in #general with yesterday's key decisions, owner-level action items, and blockers so engineering managers skip 500-message catchups.",
  openGraph: {
    title: "Slack AI Summarizer",
    description:
      "Daily Slack channel digest with key decisions, per-owner action items, and blockers posted to #general at 8am.",
    url: baseUrl,
    siteName: "Slack AI Summarizer",
    type: "website"
  },
  twitter: {
    card: "summary_large_image",
    title: "Slack AI Summarizer",
    description:
      "Convert yesterday's Slack chatter into a five-bullet manager briefing every morning."
  }
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${headingFont.variable} ${bodyFont.variable}`}>
      <body>{children}</body>
    </html>
  );
}
