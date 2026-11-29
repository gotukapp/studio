create table if not exists password_reset_tokens (
  token text primary key,
  user_id text not null references users (id) on delete cascade,
  expires_at text not null,
  created_at text not null default (datetime('now'))
);

create index if not exists password_reset_tokens_user_idx
  on password_reset_tokens (user_id);
