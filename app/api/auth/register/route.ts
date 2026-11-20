import {
  allowedEmailDomainsLabel,
  clientIp,
  createEmailVerificationToken,
  createUser,
  isAllowedEmail,
  isPublishedRuntime,
  sendVerificationEmail,
} from "@/lib/auth";
import { sql } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const limited = await checkRateLimit(`auth-register:${clientIp(request)}`, 8);
  if (!limited.ok) {
    return Response.json(
      { error: "Too many attempts. Try again shortly." },
      {
        status: 429,
        headers: { "retry-after": String(limited.retryAfterSec) },
      }
    );
  }

  let body: { email?: string; password?: string; name?: string };
  try {
    body = (await request.json()) as {
      email?: string;
      password?: string;
      name?: string;
    };
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const email = body.email?.trim() ?? "";
  const password = body.password ?? "";
  if (!email || !password) {
    return Response.json(
      { error: "Email and password are required" },
      { status: 400 }
    );
  }
  if (!isAllowedEmail(email)) {
    return Response.json(
      {
        error: `Only ${allowedEmailDomainsLabel()} email accounts can register`,
      },
      { status: 403 }
    );
  }

  let createdUserId: string | null = null;
  try {
    const user = await createUser({
      email,
      password,
      name: body.name,
    });
    createdUserId = user.id;
    const token = await createEmailVerificationToken(user.id);
    const delivery = await sendVerificationEmail({
      request,
      user,
      token,
    });

    const emailSent = delivery.sent && delivery.provider === "resend";
    const published = isPublishedRuntime();

    // Never expose verification links outside local development — that would
    // bypass inbox ownership proof for Studio accounts.
    if (published && !emailSent) {
      throw new Error(
        "Email delivery is not configured. Set RESEND_API_KEY before registering Studio accounts."
      );
    }

    return Response.json(
      {
        ok: true,
        message:
          "Check your email for a confirmation link before signing in.",
        ...(!published && !emailSent
          ? { verificationUrl: delivery.verifyUrl }
          : {}),
      },
      { headers: { "cache-control": "private, no-store" } }
    );
  } catch (error) {
    if (createdUserId) {
      try {
        await sql("delete from email_verification_tokens where user_id = $1", [
          createdUserId,
        ]);
        await sql("delete from users where id = $1", [createdUserId]);
      } catch {
        // Best-effort cleanup if delivery failed after insert.
      }
    }
    return Response.json(
      {
        error:
          error instanceof Error ? error.message : "Could not create account",
      },
      { status: 400 }
    );
  }
}
