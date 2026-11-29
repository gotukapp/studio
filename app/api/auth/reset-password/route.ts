import {
  clientIp,
  createSessionToken,
  resetPasswordWithToken,
  setSessionCookie,
} from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const limited = await checkRateLimit(
    `auth-reset:${clientIp(request)}`,
    8
  );
  if (!limited.ok) {
    return Response.json(
      { error: "Too many attempts. Try again shortly." },
      {
        status: 429,
        headers: { "retry-after": String(limited.retryAfterSec) },
      }
    );
  }

  let body: { token?: string; password?: string };
  try {
    body = (await request.json()) as { token?: string; password?: string };
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const token = body.token?.trim() ?? "";
  const password = body.password ?? "";
  if (!token || !password) {
    return Response.json(
      { error: "Token and password are required" },
      { status: 400 }
    );
  }

  try {
    const user = await resetPasswordWithToken({ token, password });
    const session = await createSessionToken(user);
    await setSessionCookie(session);
    return Response.json(
      { ok: true, user },
      { headers: { "cache-control": "private, no-store" } }
    );
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof Error ? error.message : "Could not reset password",
      },
      { status: 400 }
    );
  }
}
