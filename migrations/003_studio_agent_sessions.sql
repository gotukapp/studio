create table if not exists studio_agent_sessions (
  user_id text primary key references users (id) on delete cascade,
  session_id text not null,
  continuation_token text not null,
  updated_at text not null default (datetime('now'))
);
