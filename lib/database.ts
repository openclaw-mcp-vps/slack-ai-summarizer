import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

export type SlackWorkspace = {
  teamId: string;
  teamName: string;
  accessToken: string;
  botUserId: string;
  scope: string;
  digestChannelId: string;
  digestChannelName: string;
  installedAt: string;
  billingEmail?: string;
};

export type DigestActionItem = {
  owner: string;
  item: string;
  dueDate?: string;
};

export type DigestRecord = {
  id: string;
  teamId: string;
  date: string;
  summary: string[];
  decisions: string[];
  blockers: string[];
  actionItems: DigestActionItem[];
  sourceMessageCount: number;
  postedChannelId: string;
  postedChannelName: string;
  postedThreadTs: string;
  createdAt: string;
};

export type PurchaseRecord = {
  id: string;
  email: string;
  stripeEventId: string;
  paidAt: string;
  workspaceTeamId?: string;
};

export type SlackEventRecord = {
  id: string;
  type: string;
  teamId?: string;
  createdAt: string;
  body: Record<string, unknown>;
};

type StorageFile = {
  workspaces: SlackWorkspace[];
  digests: DigestRecord[];
  purchases: PurchaseRecord[];
  slackEvents: SlackEventRecord[];
};

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "store.json");
const EMPTY_STORE: StorageFile = {
  workspaces: [],
  digests: [],
  purchases: [],
  slackEvents: [],
};

let writeQueue: Promise<unknown> = Promise.resolve();

async function ensureStoreFile() {
  await fs.mkdir(DATA_DIR, { recursive: true });

  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.writeFile(DATA_FILE, JSON.stringify(EMPTY_STORE, null, 2), "utf8");
  }
}

async function readStore(): Promise<StorageFile> {
  await ensureStoreFile();
  const raw = await fs.readFile(DATA_FILE, "utf8");
  const parsed = JSON.parse(raw) as Partial<StorageFile>;

  return {
    workspaces: parsed.workspaces ?? [],
    digests: parsed.digests ?? [],
    purchases: parsed.purchases ?? [],
    slackEvents: parsed.slackEvents ?? [],
  };
}

async function writeStore(store: StorageFile) {
  const tempFile = `${DATA_FILE}.tmp`;
  await fs.writeFile(tempFile, JSON.stringify(store, null, 2), "utf8");
  await fs.rename(tempFile, DATA_FILE);
}

async function withStoreMutation<T>(mutator: (store: StorageFile) => Promise<T> | T): Promise<T> {
  const run = async () => {
    const store = await readStore();
    const result = await mutator(store);
    await writeStore(store);
    return result;
  };

  const next = writeQueue.then(run, run);
  writeQueue = next.then(() => undefined, () => undefined);
  return next;
}

export async function listWorkspaces(): Promise<SlackWorkspace[]> {
  const store = await readStore();
  return store.workspaces.sort((a, b) => b.installedAt.localeCompare(a.installedAt));
}

export async function getWorkspace(teamId: string): Promise<SlackWorkspace | null> {
  const store = await readStore();
  return store.workspaces.find((workspace) => workspace.teamId === teamId) ?? null;
}

export async function upsertWorkspace(input: SlackWorkspace): Promise<SlackWorkspace> {
  return withStoreMutation((store) => {
    const index = store.workspaces.findIndex((workspace) => workspace.teamId === input.teamId);
    if (index >= 0) {
      store.workspaces[index] = {
        ...store.workspaces[index],
        ...input,
      };
      return store.workspaces[index];
    }

    store.workspaces.push(input);
    return input;
  });
}

export async function setWorkspaceBillingEmail(teamId: string, email: string) {
  return withStoreMutation((store) => {
    const workspace = store.workspaces.find((item) => item.teamId === teamId);
    if (!workspace) {
      return null;
    }

    workspace.billingEmail = email.toLowerCase();
    return workspace;
  });
}

export async function addDigest(
  digest: Omit<DigestRecord, "id" | "createdAt">,
): Promise<DigestRecord> {
  return withStoreMutation((store) => {
    const record: DigestRecord = {
      id: randomUUID(),
      createdAt: new Date().toISOString(),
      ...digest,
    };
    store.digests.push(record);
    return record;
  });
}

export async function hasDigestForTeamDate(teamId: string, date: string): Promise<boolean> {
  const store = await readStore();
  return store.digests.some((digest) => digest.teamId === teamId && digest.date === date);
}

export async function listDigestsByTeam(teamId: string, limit = 10): Promise<DigestRecord[]> {
  const store = await readStore();

  return store.digests
    .filter((digest) => digest.teamId === teamId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit);
}

export async function addPurchase(input: {
  email: string;
  stripeEventId: string;
  workspaceTeamId?: string;
}) {
  return withStoreMutation((store) => {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = store.purchases.find(
      (purchase) =>
        purchase.stripeEventId === input.stripeEventId ||
        (purchase.email === normalizedEmail &&
          purchase.workspaceTeamId === input.workspaceTeamId),
    );

    if (existing) {
      return existing;
    }

    const record: PurchaseRecord = {
      id: randomUUID(),
      email: normalizedEmail,
      stripeEventId: input.stripeEventId,
      paidAt: new Date().toISOString(),
      workspaceTeamId: input.workspaceTeamId,
    };

    store.purchases.push(record);
    return record;
  });
}

export async function hasPaidEmail(email: string): Promise<boolean> {
  const normalizedEmail = email.trim().toLowerCase();
  const store = await readStore();
  return store.purchases.some((purchase) => purchase.email === normalizedEmail);
}

export async function recordSlackEvent(input: {
  type: string;
  teamId?: string;
  body: Record<string, unknown>;
}) {
  return withStoreMutation((store) => {
    const record: SlackEventRecord = {
      id: randomUUID(),
      type: input.type,
      teamId: input.teamId,
      body: input.body,
      createdAt: new Date().toISOString(),
    };

    store.slackEvents.push(record);

    if (store.slackEvents.length > 500) {
      store.slackEvents = store.slackEvents.slice(store.slackEvents.length - 500);
    }

    return record;
  });
}
