/** Idempotent SQLite / D1 DDL (one statement per entry). */
export const SCHEMA_STATEMENTS = [
  `create table if not exists users (
  id text primary key,
  email text not null unique,
  password_hash text not null,
  name text not null default '',
  email_verified integer not null default 0,
  created_at text not null default (datetime('now'))
)`,
  `create index if not exists users_email_idx on users (email)`,
  `create table if not exists email_verification_tokens (
  token text primary key,
  user_id text not null references users (id) on delete cascade,
  expires_at text not null,
  created_at text not null default (datetime('now'))
)`,
  `create index if not exists email_verification_tokens_user_idx
  on email_verification_tokens (user_id)`,
  `create table if not exists rate_limits (
  key text primary key,
  count integer not null,
  reset_at text not null
)`,
  `create table if not exists password_reset_tokens (
  token text primary key,
  user_id text not null references users (id) on delete cascade,
  expires_at text not null,
  created_at text not null default (datetime('now'))
)`,
  `create index if not exists password_reset_tokens_user_idx
  on password_reset_tokens (user_id)`,
  `create table if not exists lovable_projects (
  user_id text primary key references users (id) on delete cascade,
  workspace_id text not null,
  project_id text not null unique,
  created_at text not null default (datetime('now'))
)`,
  `create index if not exists lovable_projects_project_idx
  on lovable_projects (project_id)`,
] as const;
