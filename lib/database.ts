import { promises as fs } from "node:fs";
import path from "node:path";

const defaultPath = path.join(process.cwd(), ".data", "database.json");

export interface WorkspaceRecord {
  teamId: string;
  teamName: string;
  teamDomain: string;
  accessToken: string;
  botUserId: string;
  summaryChannelId: string;
  installedAt: string;
  updatedAt: string;
}

export interface PurchaseRecord {
  teamId: string;
  orderId: string;
  customerEmail: string;
  status: "active" | "inactive";
  updatedAt: string;
}

export interface DigestRecord {
  teamId: string;
  date: string;
  sourceMessageCount: number;
  postedChannelId: string;
  postedThreadTs: string;
  headline: string;
  decisions: string[];
  blockers: string[];
  actionItems: Array<{
    owner: string;
    task: string;
    due: string | null;
  }>;
  createdAt: string;
}

interface DatabaseSchema {
  workspaces: WorkspaceRecord[];
  purchases: PurchaseRecord[];
  digests: DigestRecord[];
}

async function ensureDatabaseFile() {
  const dbPath = process.env.DATABASE_PATH ?? defaultPath;
  const dbDir = path.dirname(dbPath);

  await fs.mkdir(dbDir, { recursive: true });

  try {
    await fs.access(dbPath);
  } catch {
    const seed: DatabaseSchema = {
      workspaces: [],
      purchases: [],
      digests: []
    };
    await fs.writeFile(dbPath, JSON.stringify(seed, null, 2), "utf8");
  }

  return dbPath;
}

async function readDatabase(): Promise<DatabaseSchema> {
  const dbPath = await ensureDatabaseFile();
  const file = await fs.readFile(dbPath, "utf8");
  const parsed = JSON.parse(file) as Partial<DatabaseSchema>;

  return {
    workspaces: parsed.workspaces ?? [],
    purchases: parsed.purchases ?? [],
    digests: parsed.digests ?? []
  };
}

async function writeDatabase(database: DatabaseSchema) {
  const dbPath = await ensureDatabaseFile();
  await fs.writeFile(dbPath, JSON.stringify(database, null, 2), "utf8");
}

export async function upsertWorkspace(
  workspace: Omit<WorkspaceRecord, "installedAt" | "updatedAt"> &
    Partial<Pick<WorkspaceRecord, "installedAt" | "updatedAt">>
) {
  const database = await readDatabase();
  const now = new Date().toISOString();
  const existingIndex = database.workspaces.findIndex(
    (entry) => entry.teamId === workspace.teamId
  );

  const normalized: WorkspaceRecord = {
    ...workspace,
    installedAt:
      workspace.installedAt ??
      database.workspaces[existingIndex]?.installedAt ??
      now,
    updatedAt: now
  };

  if (existingIndex >= 0) {
    database.workspaces[existingIndex] = normalized;
  } else {
    database.workspaces.push(normalized);
  }

  await writeDatabase(database);
  return normalized;
}

export async function getWorkspace(teamId: string) {
  const database = await readDatabase();
  return database.workspaces.find((entry) => entry.teamId === teamId) ?? null;
}

export async function listWorkspaces() {
  const database = await readDatabase();
  return database.workspaces;
}

export async function upsertPurchase(
  purchase: Omit<PurchaseRecord, "updatedAt"> &
    Partial<Pick<PurchaseRecord, "updatedAt">>
) {
  const database = await readDatabase();
  const now = new Date().toISOString();
  const existingIndex = database.purchases.findIndex(
    (entry) => entry.teamId === purchase.teamId
  );

  const normalized: PurchaseRecord = {
    ...purchase,
    updatedAt: purchase.updatedAt ?? now
  };

  if (existingIndex >= 0) {
    database.purchases[existingIndex] = normalized;
  } else {
    database.purchases.push(normalized);
  }

  await writeDatabase(database);
  return normalized;
}

export async function isWorkspacePaid(teamId: string) {
  const database = await readDatabase();
  const purchase = database.purchases.find((entry) => entry.teamId === teamId);
  return purchase?.status === "active";
}

export async function listPaidWorkspaces() {
  const database = await readDatabase();
  const activeTeamIds = new Set(
    database.purchases
      .filter((entry) => entry.status === "active")
      .map((entry) => entry.teamId)
  );

  return database.workspaces.filter((entry) => activeTeamIds.has(entry.teamId));
}

export async function saveDigest(
  digest: Omit<DigestRecord, "createdAt"> & Partial<Pick<DigestRecord, "createdAt">>
) {
  const database = await readDatabase();
  const normalized: DigestRecord = {
    ...digest,
    createdAt: digest.createdAt ?? new Date().toISOString()
  };

  database.digests.unshift(normalized);
  database.digests = database.digests.slice(0, 250);

  await writeDatabase(database);
  return normalized;
}

export async function getLatestDigest(teamId: string) {
  const database = await readDatabase();
  return database.digests.find((entry) => entry.teamId === teamId) ?? null;
}
