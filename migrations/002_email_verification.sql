alter table users
  add column if not exists email_verified boolean not null default false;

create table if not exists email_verification_tokens (
  token text primary key,
  user_id text not null references users (id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists email_verification_tokens_user_idx
  on email_verification_tokens (user_id);
