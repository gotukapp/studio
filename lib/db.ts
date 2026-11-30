import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { isPublishedRuntime } from "@/lib/runtime";
import { SCHEMA_STATEMENTS } from "@/lib/schema-sql";

type D1Prepared = {
  bind: (...values: unknown[]) => {
    all: () => Promise<{ results: unknown[] }>;
    run: () => Promise<unknown>;
  };
  all: () => Promise<{ results: unknown[] }>;
  run: () => Promise<unknown>;
};

type D1Database = {
  prepare: (query: string) => D1Prepared;
  batch?: (statements: D1Prepared[]) => Promise<unknown>;
};

type LocalDatabase = {
  prepare: (query: string) => {
    all: (...values: unknown[]) => unknown[];
    run: (...values: unknown[]) => unknown;
  };
  exec: (sql: string) => unknown;
};

let d1: D1Database | undefined | null;
let d1SchemaReady: Promise<void> | undefined;
let localDb: LocalDatabase | undefined;
let localReady: Promise<LocalDatabase> | undefined;

/** Convert Postgres-style $1 placeholders to D1/SQLite `?`. */
function toSqlite(text: string, params: unknown[]) {
  const values: unknown[] = [];
  const sql = text.replace(/\$(\d+)/g, (_, raw: string) => {
    values.push(params[Number(raw) - 1]);
    return "?";
  });
  return { sql, values };
}

async function ensureD1Schema(db: D1Database) {
  d1SchemaReady ??= (async () => {
    for (const statement of SCHEMA_STATEMENTS) {
      await db.prepare(statement).run();
    }
  })().catch((error: unknown) => {
    d1SchemaReady = undefined;
    throw error;
  });
  await d1SchemaReady;
}

async function getD1(): Promise<D1Database | null> {
  if (d1 !== undefined) {
    if (d1) await ensureD1Schema(d1);
    return d1;
  }
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const { env } = await getCloudflareContext({ async: true });
    const binding = (env as { DB?: D1Database }).DB;
    d1 = binding ?? null;
  } catch {
    // Not running inside Cloudflare / OpenNext bindings.
    d1 = null;
  }
  if (d1) await ensureD1Schema(d1);
  return d1;
}

async function getLocalDb(): Promise<LocalDatabase> {
  if (localDb) return localDb;
  localReady ??= (async () => {
    const Database = (await import("better-sqlite3")).default;
    const path = join(process.cwd(), ".data", "gotuk.sqlite");
    mkdirSync(dirname(path), { recursive: true });
    const db = new Database(path);
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    for (const statement of SCHEMA_STATEMENTS) {
      db.exec(statement);
    }
    localDb = db as unknown as LocalDatabase;
    return localDb;
  })().catch((error: unknown) => {
    localReady = undefined;
    throw error;
  });
  return localReady;
}

export async function hasDatabase() {
  return (await getD1()) !== null || !isPublishedRuntime();
}

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  const { sql: query, values } = toSqlite(text, params);
  const remote = await getD1();

  if (remote) {
    const result = await remote.prepare(query).bind(...values).all();
    return (result.results ?? []) as T[];
  }

  if (isPublishedRuntime()) {
    throw new Error(
      "Cloudflare D1 binding `DB` is required in published environments"
    );
  }

  const db = await getLocalDb();
  const stmt = db.prepare(query);
  // better-sqlite3: SELECT vs mutation
  const trimmed = query.trim().toLowerCase();
  if (
    trimmed.startsWith("select") ||
    trimmed.startsWith("pragma") ||
    trimmed.startsWith("with")
  ) {
    return stmt.all(...values) as T[];
  }
  stmt.run(...values);
  return [] as T[];
}
