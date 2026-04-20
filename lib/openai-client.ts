import OpenAI from "openai";
import { z } from "zod";

import type { ChannelMessage } from "@/lib/slack-client";

const actionItemSchema = z.object({
  owner: z.string().min(1),
  task: z.string().min(1),
  due: z.string().trim().min(1).nullable().optional().default(null)
});

const summarySchema = z.object({
  headline: z.string().min(1).max(180),
  decisions: z.array(z.string().min(1)).max(5),
  actionItems: z.array(actionItemSchema).max(12),
  blockers: z.array(z.string().min(1)).max(8)
});

export type DigestSummary = z.infer<typeof summarySchema>;

function getOpenAIClient() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is required to generate daily summaries.");
  }
  return new OpenAI({ apiKey });
}

export async function summarizeChannelActivity(params: {
  messages: ChannelMessage[];
  dateLabel: string;
  channelName: string;
}): Promise<DigestSummary> {
  if (params.messages.length === 0) {
    return {
      headline: "No meaningful channel activity was recorded yesterday.",
      decisions: [],
      actionItems: [],
      blockers: []
    };
  }

  const transcript = params.messages
    .map((message) => {
      const timestamp = new Date(Number(message.ts) * 1000).toISOString();
      return `[${timestamp}] ${message.author}: ${message.text}`;
    })
    .join("\n");

  const model = process.env.OPENAI_MODEL ?? "gpt-4.1-mini";
  const client = getOpenAIClient();

  const completion = await client.chat.completions.create({
    model,
    temperature: 0.1,
    response_format: {
      type: "json_object"
    },
    messages: [
      {
        role: "system",
        content:
          "You extract high-signal operational summaries for engineering leaders. Return strict JSON with keys headline, decisions, actionItems, blockers. Keep decisions and blockers concise. actionItems must include clear owner names as written in conversation where possible."
      },
      {
        role: "user",
        content: `Summarize #${params.channelName} activity for ${params.dateLabel}.\n\nRequirements:\n- headline: one sentence that captures the day\n- decisions: up to 5 concrete decisions\n- actionItems: each with owner, task, due (null if not mentioned)\n- blockers: raised risks or blocked work\n\nTranscript:\n${transcript}`
      }
    ]
  });

  const raw = completion.choices[0]?.message?.content;

  if (!raw) {
    throw new Error("OpenAI returned an empty summary response.");
  }

  const parsed = JSON.parse(raw) as unknown;
  return summarySchema.parse(parsed);
}
