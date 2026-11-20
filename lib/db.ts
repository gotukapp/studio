import { readdir, readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import { isPublishedRuntime } from "@/lib/runtime";

let pool: pg.Pool | undefined;
let local: Promise<PGlite> | undefined;
let resolvedUrl: string | undefined;

async function getDatabaseUrl() {
  if (resolvedUrl !== undefined) return resolvedUrl;

  const fromEnv = process.env.DATABASE_URL?.trim() ?? "";
  if (fromEnv) {
    resolvedUrl = fromEnv;
    return resolvedUrl;
  }

  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const { env } = await getCloudflareContext({ async: true });
    const hyperdrive = (
      env as { HYPERDRIVE?: { connectionString?: string } }
    ).HYPERDRIVE;
    if (hyperdrive?.connectionString) {
      resolvedUrl = hyperdrive.connectionString;
      return resolvedUrl;
    }
  } catch {
    // Not running inside Cloudflare Workers / OpenNext.
  }

  resolvedUrl = "";
  return resolvedUrl;
}

export async function hasPostgres() {
  return (await getDatabaseUrl()) !== "";
}

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  const databaseUrl = await getDatabaseUrl();

  if (databaseUrl !== "") {
    pool ??= new pg.Pool({ connectionString: databaseUrl, max: 5 });
    return (await pool.query(text, params)).rows as T[];
  }

  if (isPublishedRuntime()) {
    throw new Error(
      "DATABASE_URL (or Cloudflare Hyperdrive) is required in published environments"
    );
  }

  local ??= startLocal().catch((error: unknown) => {
    local = undefined;
    throw error;
  });
  return (await (await local).query<T>(text, params)).rows;
}

async function startLocal(): Promise<PGlite> {
  const db = new PGlite();
  const files = (await readdir("migrations").catch(() => []))
    .filter((f) => f.endsWith(".sql"))
    .sort();
  for (const file of files) {
    await db.exec(await readFile(`migrations/${file}`, "utf8"));
  }
  return db;
}
