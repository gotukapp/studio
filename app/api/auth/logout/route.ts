import { clearSessionCookie } from "@/lib/auth";

export async function POST() {
  await clearSessionCookie();
  return Response.json(
    { ok: true },
    { headers: { "cache-control": "private, no-store" } }
  );
}
