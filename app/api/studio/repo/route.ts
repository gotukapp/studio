import { requireSessionUser } from "@/lib/auth";
import {
  ensureEditBranch,
  getRepoFile,
  githubBaseBranch,
  githubEditBranch,
  githubRepoSlug,
  isGithubConfigured,
} from "@/lib/github-repo";

const SITE_JSON_PATH = "content/site.json";

export async function GET(request: Request) {
  const user = await requireSessionUser(request);
  if (user instanceof Response) return user;

  if (!isGithubConfigured()) {
    return Response.json(
      {
        configured: false,
        repo: githubRepoSlug(),
        message:
          "GITHUB_TOKEN not set — Studio edits stay local until a token with contents:write is configured.",
      },
      { headers: { "cache-control": "private, no-store" } }
    );
  }

  try {
    const branchInfo = await ensureEditBranch();
    const file = await getRepoFile(SITE_JSON_PATH, branchInfo.branch);
    return Response.json(
      {
        configured: true,
        repo: githubRepoSlug(),
        baseBranch: githubBaseBranch(),
        editBranch: githubEditBranch(),
        branchSha: branchInfo.sha,
        siteJson: file
          ? { path: file.path, sha: file.sha, bytes: file.content.length }
          : null,
      },
      { headers: { "cache-control": "private, no-store" } }
    );
  } catch (error) {
    return Response.json(
      {
        configured: true,
        repo: githubRepoSlug(),
        error:
          error instanceof Error ? error.message.slice(0, 300) : "GitHub error",
      },
      {
        status: 502,
        headers: { "cache-control": "private, no-store" },
      }
    );
  }
}
