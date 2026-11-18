import {
  createSessionToken,
  findUserByEmail,
  isAllowedEmail,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";

export async function POST(request: Request) {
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
      { error: "Only @gotuk.pt email accounts can sign in" },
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

  const user = { id: row.id, email: row.email, name: row.name };
  const token = await createSessionToken(user);
  await setSessionCookie(token);
  return Response.json(
    { user },
    { headers: { "cache-control": "private, no-store" } }
  );
}
