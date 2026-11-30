import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import {
  ALLOWED_EMAIL_DOMAINS,
  allowedEmailDomainsLabel,
} from "@/lib/auth-shared";
import { sql } from "@/lib/db";
import { appOriginFromRequest, sendEmail } from "@/lib/email";
import { isPublishedRuntime } from "@/lib/runtime";

export { ALLOWED_EMAIL_DOMAINS, allowedEmailDomainsLabel, isPublishedRuntime };

const COOKIE_NAME = "gotuk_studio_session";
const SESSION_DAYS = 14;
const VERIFY_HOURS = 24;
const RESET_HOURS = 1;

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
  email_verified: number | boolean;
};

function isEmailVerified(value: number | boolean | null | undefined) {
  return value === true || value === 1;
}

/** Ephemeral local-only secret — never a fixed published string. */
let localDevSecret: string | undefined;

function sessionSecret() {
  const fromEnv = process.env.SESSION_SECRET?.trim();
  if (fromEnv && fromEnv.length >= 16) return fromEnv;
  if (isPublishedRuntime()) {
    throw new Error(
      "SESSION_SECRET must be set to a strong value (16+ characters)"
    );
  }
  localDevSecret ??= randomBytes(32).toString("base64url");
  return localDevSecret;
}

function secretKey() {
  return new TextEncoder().encode(sessionSecret());
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function isAllowedEmail(email: string) {
  const normalized = normalizeEmail(email);
  return ALLOWED_EMAIL_DOMAINS.some((domain) =>
    normalized.endsWith(`@${domain}`)
  );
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
    "select id, email, password_hash, name, email_verified from users where email = $1 limit 1",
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
    throw new Error(
      `Only ${allowedEmailDomainsLabel()} emails can register`
    );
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
    email
      .split("@")[0]
      .replace(/[._-]+/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());
  await sql(
    "insert into users (id, email, password_hash, name, email_verified) values ($1, $2, $3, $4, 0)",
    [id, email, hashPassword(input.password), name]
  );
  return { id, email, name } satisfies StudioUser;
}

export async function createEmailVerificationToken(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + VERIFY_HOURS * 60 * 60 * 1000);
  await sql("delete from email_verification_tokens where user_id = $1", [
    userId,
  ]);
  await sql(
    "insert into email_verification_tokens (token, user_id, expires_at) values ($1, $2, $3)",
    [token, userId, expiresAt.toISOString()]
  );
  return token;
}

export async function sendVerificationEmail(input: {
  request: Request;
  user: StudioUser;
  token: string;
}) {
  const origin = appOriginFromRequest(input.request);
  const verifyUrl = `${origin}/api/auth/verify?token=${encodeURIComponent(input.token)}`;
  const result = await sendEmail({
    to: input.user.email,
    subject: "Confirm your GoTuk Studio account",
    text: `Confirm your Studio account:\n\n${verifyUrl}\n\nThis link expires in ${VERIFY_HOURS} hours.`,
    html: `<p>Confirm your GoTuk Studio account:</p><p><a href="${verifyUrl}">${verifyUrl}</a></p><p>This link expires in ${VERIFY_HOURS} hours.</p>`,
  });
  return { ...result, verifyUrl };
}

export async function verifyEmailToken(token: string) {
  const rows = await sql<{ user_id: string; expires_at: string }>(
    "select user_id, expires_at from email_verification_tokens where token = $1 limit 1",
    [token]
  );
  const row = rows[0];
  if (!row) throw new Error("Invalid or expired verification link");
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await sql("delete from email_verification_tokens where token = $1", [token]);
    throw new Error("Invalid or expired verification link");
  }

  await sql("update users set email_verified = 1 where id = $1", [
    row.user_id,
  ]);
  await sql("delete from email_verification_tokens where user_id = $1", [
    row.user_id,
  ]);

  const users = await sql<UserRow>(
    "select id, email, password_hash, name, email_verified from users where id = $1 limit 1",
    [row.user_id]
  );
  const user = users[0];
  if (!user) throw new Error("Account not found");
  return {
    id: user.id,
    email: user.email,
    name: user.name,
  } satisfies StudioUser;
}

export async function createPasswordResetToken(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + RESET_HOURS * 60 * 60 * 1000);
  await sql("delete from password_reset_tokens where user_id = $1", [userId]);
  await sql(
    "insert into password_reset_tokens (token, user_id, expires_at) values ($1, $2, $3)",
    [token, userId, expiresAt.toISOString()]
  );
  return token;
}

export async function sendPasswordResetEmail(input: {
  request: Request;
  user: StudioUser;
  token: string;
}) {
  const origin = appOriginFromRequest(input.request);
  const resetUrl = `${origin}/admin/reset?token=${encodeURIComponent(input.token)}`;
  const result = await sendEmail({
    to: input.user.email,
    subject: "Reset your GoTuk Studio password",
    text: `Reset your Studio password:\n\n${resetUrl}\n\nThis link expires in ${RESET_HOURS} hour.`,
    html: `<p>Reset your GoTuk Studio password:</p><p><a href="${resetUrl}">${resetUrl}</a></p><p>This link expires in ${RESET_HOURS} hour.</p>`,
  });
  return { ...result, resetUrl };
}

export async function resetPasswordWithToken(input: {
  token: string;
  password: string;
}) {
  if (input.password.length < 8) {
    throw new Error("Password must be at least 8 characters");
  }

  const rows = await sql<{ user_id: string; expires_at: string }>(
    "select user_id, expires_at from password_reset_tokens where token = $1 limit 1",
    [input.token]
  );
  const row = rows[0];
  if (!row) throw new Error("Invalid or expired reset link");
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await sql("delete from password_reset_tokens where token = $1", [
      input.token,
    ]);
    throw new Error("Invalid or expired reset link");
  }

  await sql("update users set password_hash = $1, email_verified = 1 where id = $2", [
    hashPassword(input.password),
    row.user_id,
  ]);
  await sql("delete from password_reset_tokens where user_id = $1", [
    row.user_id,
  ]);

  const users = await sql<UserRow>(
    "select id, email, password_hash, name, email_verified from users where id = $1 limit 1",
    [row.user_id]
  );
  const user = users[0];
  if (!user) throw new Error("Account not found");
  return {
    id: user.id,
    email: user.email,
    name: user.name,
  } satisfies StudioUser;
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

async function activeUserFromToken(payload: {
  sub?: string;
  email?: unknown;
}): Promise<StudioUser | null> {
  const id = typeof payload.sub === "string" ? payload.sub : "";
  const emailClaim =
    typeof payload.email === "string" ? normalizeEmail(payload.email) : "";
  if (!id || !emailClaim || !isAllowedEmail(emailClaim)) return null;

  const rows = await sql<UserRow>(
    "select id, email, password_hash, name, email_verified from users where id = $1 limit 1",
    [id]
  );
  const row = rows[0];
  if (!row) return null;
  const email = normalizeEmail(row.email);
  if (
    !isEmailVerified(row.email_verified) ||
    email !== emailClaim ||
    !isAllowedEmail(email)
  ) {
    return null;
  }
  return { id: row.id, email, name: row.name };
}

export async function readSessionUser(): Promise<StudioUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    return activeUserFromToken(payload);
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
      const user = await activeUserFromToken(payload);
      if (!user) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
      }
      return user;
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

export function clientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip") || "unknown";
}
