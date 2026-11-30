import { sql } from "@/lib/db";

export type LovableProjectRow = {
  user_id: string;
  workspace_id: string;
  project_id: string;
  created_at: string;
};

export async function getLovableProjectForUser(userId: string) {
  const rows = await sql<LovableProjectRow>(
    `select user_id, workspace_id, project_id, created_at
     from lovable_projects
     where user_id = $1
     limit 1`,
    [userId]
  );
  return rows[0] ?? null;
}

export async function saveLovableProject(input: {
  userId: string;
  workspaceId: string;
  projectId: string;
}) {
  await sql(
    `insert into lovable_projects (user_id, workspace_id, project_id)
     values ($1, $2, $3)
     on conflict (user_id) do update set
       workspace_id = excluded.workspace_id,
       project_id = excluded.project_id`,
    [input.userId, input.workspaceId, input.projectId]
  );
}
