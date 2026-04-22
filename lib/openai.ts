import OpenAI from "openai";

export type DigestMessageInput = {
  channelName: string;
  userName: string;
  text: string;
  ts: string;
};

export type DigestActionItem = {
  owner: string;
  item: string;
  dueDate?: string;
};

export type DigestResult = {
  summary: string[];
  decisions: string[];
  blockers: string[];
  actionItems: DigestActionItem[];
};

const DEFAULT_MODEL = "gpt-4.1-mini";

function parseJsonSafely(value: string | null | undefined): Record<string, unknown> {
  if (!value) {
    return {};
  }

  try {
    return JSON.parse(value) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function toStringArray(input: unknown, max = 8): string[] {
  if (!Array.isArray(input)) {
    return [];
  }

  return input
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, max);
}

function toActionItems(input: unknown, max = 20): DigestActionItem[] {
  if (!Array.isArray(input)) {
    return [];
  }

  const actionItems: DigestActionItem[] = [];

  for (const item of input) {
    if (!item || typeof item !== "object") {
      continue;
    }

    const row = item as Record<string, unknown>;
    const owner = typeof row.owner === "string" ? row.owner.trim() : "Unassigned";
    const task =
      typeof row.item === "string"
        ? row.item.trim()
        : typeof row.task === "string"
          ? row.task.trim()
          : "";

    if (!task) {
      continue;
    }

    const dueDate =
      typeof row.dueDate === "string"
        ? row.dueDate.trim()
        : typeof row.due_date === "string"
          ? row.due_date.trim()
          : undefined;

    actionItems.push({
      owner,
      item: task,
      dueDate: dueDate || undefined,
    });

    if (actionItems.length >= max) {
      break;
    }
  }

  return actionItems;
}

function buildMessageTranscript(messages: DigestMessageInput[]): string {
  return messages
    .map((message) => {
      const cleanedText = message.text.replace(/\s+/g, " ").trim();
      return `[${message.channelName}] [${message.ts}] ${message.userName}: ${cleanedText}`;
    })
    .join("\n");
}

export async function generateDailyDigest(params: {
  workspaceName: string;
  dateLabel: string;
  messages: DigestMessageInput[];
}): Promise<DigestResult> {
  const { workspaceName, dateLabel, messages } = params;

  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured.");
  }

  if (messages.length === 0) {
    return {
      summary: [
        "No actionable channel activity was detected yesterday.",
        "No decisions were recorded in public channels.",
        "No blockers were raised in the reviewed messages.",
      ],
      decisions: [],
      blockers: [],
      actionItems: [],
    };
  }

  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const systemPrompt = [
    "You are a staff engineering manager writing a concise daily brief.",
    "Return valid JSON only.",
    "Focus on concrete decisions, owner-specific action items, and blockers.",
    "Ignore social chatter and repetitive updates.",
    "Each summary bullet must be a complete sentence and actionable.",
  ].join(" ");

  const userPrompt = [
    `Workspace: ${workspaceName}`,
    `Digest date: ${dateLabel}`,
    "Analyze this Slack transcript from yesterday and extract the highest-signal information.",
    "Return JSON with keys:",
    "summary: string[] (exactly 5 bullets)",
    "decisions: string[] (up to 6)",
    "blockers: string[] (up to 6)",
    "actionItems: [{ owner: string, item: string, dueDate?: string }] (up to 20)",
    "If a field has no data, return an empty array.",
    "Transcript:",
    buildMessageTranscript(messages),
  ].join("\n\n");

  const completion = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL || DEFAULT_MODEL,
    temperature: 0.1,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
  });

  const parsed = parseJsonSafely(completion.choices[0]?.message?.content);

  const summary = toStringArray(parsed.summary, 5);
  const decisions = toStringArray(parsed.decisions, 6);
  const blockers = toStringArray(parsed.blockers, 6);
  const actionItems = toActionItems(parsed.actionItems, 20);

  return {
    summary,
    decisions,
    blockers,
    actionItems,
  };
}
