import {
  allowedEmailDomainsLabel,
  clientIp,
  createSessionToken,
  createUser,
  isAllowedEmail,
  setSessionCookie,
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

  let body: {
    email?: string;
    password?: string;
    name?: string;
    inviteCode?: string;
  };
  try {
    body = (await request.json()) as {
      email?: string;
      password?: string;
      name?: string;
      inviteCode?: string;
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
      inviteCode: body.inviteCode,
    });
    const token = await createSessionToken(user);
    await setSessionCookie(token);
    return Response.json(
      { user },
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
