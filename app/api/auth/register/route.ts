import {
  allowedEmailDomainsLabel,
  clientIp,
  createEmailVerificationToken,
  createUser,
  isAllowedEmail,
  sendVerificationEmail,
} from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const limited = checkRateLimit(`auth-register:${clientIp(request)}`, 8);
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

  try {
    const user = await createUser({
      email,
      password,
      name: body.name,
    });
    const token = await createEmailVerificationToken(user.id);
    const delivery = await sendVerificationEmail({
      request,
      user,
      token,
    });

    const emailSent = delivery.sent && delivery.provider === "resend";
    return Response.json(
      {
        ok: true,
        message: emailSent
          ? "Check your email for a confirmation link before signing in."
          : "Email delivery is not configured here — use the verification link below.",
        // When Resend is missing/unavailable, expose the link so signup is not blocked
        ...(!emailSent ? { verificationUrl: delivery.verifyUrl } : {}),
      },
      { headers: { "cache-control": "private, no-store" } }
    );
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof Error ? error.message : "Could not create account",
      },
      { status: 400 }
    );
  }
}
