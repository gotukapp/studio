import { hasDatabase, sql } from "@/lib/db";

type Bucket = { count: number; resetAt: number };

const memoryBuckets = new Map<string, Bucket>();

function memoryCheck(
  key: string,
  limit: number,
  windowMs: number
): { ok: true } | { ok: false; retryAfterSec: number } {
  const now = Date.now();
  const current = memoryBuckets.get(key);
  if (!current || current.resetAt <= now) {
    memoryBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true };
  }
  if (current.count >= limit) {
    return {
      ok: false,
      retryAfterSec: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }
  current.count += 1;
  memoryBuckets.set(key, current);
  return { ok: true };
}

/**
 * Shared rate limit. Uses D1 (or local SQLite) when available so limits
 * apply across isolates; falls back to process memory otherwise.
 */
export async function checkRateLimit(
  key: string,
  limit = 20,
  windowMs = 10 * 60 * 1000
): Promise<{ ok: true } | { ok: false; retryAfterSec: number }> {
  if (!(await hasDatabase())) {
    return memoryCheck(key, limit, windowMs);
  }

  const now = Date.now();
  const rows = await sql<{ count: number; reset_at: string }>(
    "select count, reset_at from rate_limits where key = $1 limit 1",
    [key]
  );
  const row = rows[0];
  const resetAt = row ? new Date(row.reset_at).getTime() : 0;

  if (!row || resetAt <= now) {
    const nextReset = new Date(now + windowMs).toISOString();
    await sql(
      `insert into rate_limits (key, count, reset_at) values ($1, 1, $2)
       on conflict (key) do update set count = 1, reset_at = excluded.reset_at`,
      [key, nextReset]
    );
    return { ok: true };
  }

  if (row.count >= limit) {
    return {
      ok: false,
      retryAfterSec: Math.max(1, Math.ceil((resetAt - now) / 1000)),
    };
  }

  await sql("update rate_limits set count = count + 1 where key = $1", [key]);
  return { ok: true };
}
