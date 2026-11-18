import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { ALLOWED_EMAIL_DOMAIN } from "@/lib/auth-shared";
import { sql } from "@/lib/db";

export { ALLOWED_EMAIL_DOMAIN };
const COOKIE_NAME = "gotuk_studio_session";
const SESSION_DAYS = 14;

export type StudioUser = {
  id: string;
  email: string;
  name: string;
};

type UserRow = {
  id: string;
  email: string;
  password_hash: string;
  name: string;
};

function sessionSecret() {
  const fromEnv = process.env.SESSION_SECRET?.trim();
  if (fromEnv && fromEnv.length >= 16) return fromEnv;
  // Local/dev fallback only — published app should set SESSION_SECRET.
  return "gotuk-local-dev-session-secret";
}

function secretKey() {
  return new TextEncoder().encode(sessionSecret());
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function isAllowedEmail(email: string) {
  const normalized = normalizeEmail(email);
  return normalized.endsWith(`@${ALLOWED_EMAIL_DOMAIN}`);
}

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const next = scryptSync(password, salt, 64);
  const prev = Buffer.from(hash, "hex");
  if (prev.length !== next.length) return false;
  return timingSafeEqual(prev, next);
}

export async function findUserByEmail(email: string) {
  const rows = await sql<UserRow>(
    "select id, email, password_hash, name from users where email = $1 limit 1",
    [normalizeEmail(email)]
  );
  return rows[0] ?? null;
}

export async function createUser(input: {
  email: string;
  password: string;
  name?: string;
}) {
  const email = normalizeEmail(input.email);
  if (!isAllowedEmail(email)) {
    throw new Error(`Only @${ALLOWED_EMAIL_DOMAIN} emails can register`);
  }
  if (input.password.length < 8) {
    throw new Error("Password must be at least 8 characters");
  }
  const existing = await findUserByEmail(email);
  if (existing) {
    throw new Error("An account with this email already exists");
  }
  const id = createHash("sha256")
    .update(`${email}:${Date.now()}:${randomBytes(8).toString("hex")}`)
    .digest("hex")
    .slice(0, 24);
  const name =
    input.name?.trim() ||
    email.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  await sql(
    "insert into users (id, email, password_hash, name) values ($1, $2, $3, $4)",
    [id, email, hashPassword(input.password), name]
  );
  return { id, email, name } satisfies StudioUser;
}

export async function createSessionToken(user: StudioUser) {
  return new SignJWT({
    email: user.email,
    name: user.name,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secretKey());
}

export async function setSessionCookie(token: string) {
  const jar = await cookies();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}

export async function readSessionUser(): Promise<StudioUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    const id = typeof payload.sub === "string" ? payload.sub : "";
    const email =
      typeof payload.email === "string" ? normalizeEmail(payload.email) : "";
    const name = typeof payload.name === "string" ? payload.name : "";
    if (!id || !email || !isAllowedEmail(email)) return null;
    return { id, email, name };
  } catch {
    return null;
  }
}

export async function requireSessionUser(
  request?: Request
): Promise<StudioUser | Response> {
  if (request) {
    const cookie = request.headers.get("cookie") || "";
    const match = cookie.match(
      new RegExp(`(?:^|;\\s*)${COOKIE_NAME}=([^;]+)`)
    );
    if (!match) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
    try {
      const { payload } = await jwtVerify(
        decodeURIComponent(match[1]),
        secretKey()
      );
      const id = typeof payload.sub === "string" ? payload.sub : "";
      const email =
        typeof payload.email === "string" ? normalizeEmail(payload.email) : "";
      const name = typeof payload.name === "string" ? payload.name : "";
      if (!id || !email || !isAllowedEmail(email)) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
      }
      return { id, email, name };
    } catch {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const user = await readSessionUser();
  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  return user;
}
