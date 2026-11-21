import {
  allowedEmailDomainsLabel,
  clientIp,
  createSessionToken,
  findUserByEmail,
  isAllowedEmail,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const limited = await checkRateLimit(`auth-login:${clientIp(request)}`, 12);
  if (!limited.ok) {
    return Response.json(
      { error: "Too many attempts. Try again shortly." },
      {
        status: 429,
        headers: { "retry-after": String(limited.retryAfterSec) },
      }
    );
  }

  let body: { email?: string; password?: string };
  try {
    body = (await request.json()) as { email?: string; password?: string };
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
        error: `Only ${allowedEmailDomainsLabel()} email accounts can sign in`,
      },
      { status: 403 }
    );
  }

  const row = await findUserByEmail(email);
  if (!row || !verifyPassword(password, row.password_hash)) {
    return Response.json(
      { error: "Invalid email or password" },
      { status: 401 }
    );
  }
  if (!(row.email_verified === true || row.email_verified === 1)) {
    return Response.json(
      {
        error:
          "Confirm your email first. Check your inbox for the verification link.",
      },
      { status: 403 }
    );
  }

  const user = { id: row.id, email: row.email, name: row.name };
  const token = await createSessionToken(user);
  await setSessionCookie(token);
  return Response.json(
    { user },
    { headers: { "cache-control": "private, no-store" } }
  );
}
