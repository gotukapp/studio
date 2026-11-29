import {
  clientIp,
  createPasswordResetToken,
  findUserByEmail,
  isAllowedEmail,
  isPublishedRuntime,
  sendPasswordResetEmail,
} from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";

const GENERIC_MESSAGE =
  "If that email has a Studio account, we sent a password reset link.";

export async function POST(request: Request) {
  const limited = await checkRateLimit(
    `auth-forgot:${clientIp(request)}`,
    6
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

  let body: { email?: string };
  try {
    body = (await request.json()) as { email?: string };
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const email = body.email?.trim() ?? "";
  if (!email) {
    return Response.json({ error: "Email is required" }, { status: 400 });
  }
  if (!isAllowedEmail(email)) {
    // Same generic reply — do not reveal domain policy differences.
    return Response.json(
      { ok: true, message: GENERIC_MESSAGE },
      { headers: { "cache-control": "private, no-store" } }
    );
  }

  try {
    const row = await findUserByEmail(email);
    if (row) {
      const user = { id: row.id, email: row.email, name: row.name };
      const token = await createPasswordResetToken(user.id);
      const delivery = await sendPasswordResetEmail({
        request,
        user,
        token,
      });

      return Response.json(
        {
          ok: true,
          message: GENERIC_MESSAGE,
          ...(!isPublishedRuntime() && !delivery.sent
            ? { resetUrl: delivery.resetUrl }
            : {}),
        },
        { headers: { "cache-control": "private, no-store" } }
      );
    }
  } catch (error) {
    // Avoid account enumeration; only surface delivery config failures in published.
    if (isPublishedRuntime()) {
      return Response.json(
        {
          error:
            error instanceof Error
              ? error.message
              : "Could not send reset email",
        },
        { status: 400 }
      );
    }
  }

  return Response.json(
    { ok: true, message: GENERIC_MESSAGE },
    { headers: { "cache-control": "private, no-store" } }
  );
}
