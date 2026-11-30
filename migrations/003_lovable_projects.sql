create table if not exists lovable_projects (
  user_id text primary key references users (id) on delete cascade,
  workspace_id text not null,
  project_id text not null unique,
  created_at text not null default (datetime('now'))
);

create index if not exists lovable_projects_project_idx
  on lovable_projects (project_id);
