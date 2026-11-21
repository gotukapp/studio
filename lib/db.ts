import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { isPublishedRuntime } from "@/lib/runtime";

type D1Prepared = {
  bind: (...values: unknown[]) => {
    all: () => Promise<{ results: unknown[] }>;
    run: () => Promise<unknown>;
  };
};

type D1Database = {
  prepare: (query: string) => D1Prepared;
};

type LocalDatabase = {
  prepare: (query: string) => {
    all: (...values: unknown[]) => unknown[];
    run: (...values: unknown[]) => unknown;
  };
};

let d1: D1Database | undefined | null;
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

async function getD1(): Promise<D1Database | null> {
  if (d1 !== undefined) return d1;
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const { env } = await getCloudflareContext({ async: true });
    const binding = (env as { DB?: D1Database }).DB;
    if (binding) {
      d1 = binding;
      return d1;
    }
  } catch {
    // Not running inside Cloudflare / OpenNext bindings.
  }
  d1 = null;
  return null;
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
    const { readdir, readFile } = await import("node:fs/promises");
    const files = (await readdir("migrations").catch(() => []))
      .filter((f) => f.endsWith(".sql"))
      .sort();
    for (const file of files) {
      db.exec(await readFile(`migrations/${file}`, "utf8"));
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
