import {
  createSessionToken,
  createUser,
  isAllowedEmail,
  setSessionCookie,
} from "@/lib/auth";

export async function POST(request: Request) {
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
      { error: "Only @gotuk.pt email accounts can register" },
      { status: 403 }
    );
  }

  try {
    const user = await createUser({
      email,
      password,
      name: body.name,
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
