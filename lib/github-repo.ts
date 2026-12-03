/**
 * Server-side GitHub helpers for Studio.
 * Workers can't run `git clone`; we fetch files and commit via the Git Data API.
 */

export type RepoFile = {
  path: string;
  content: string;
  sha?: string;
};

export type CommitResult = {
  branch: string;
  commitSha: string;
  htmlUrl: string;
  paths: string[];
};

export type TreeEntry = {
  path: string;
  type: "blob" | "tree";
  sha: string;
  size?: number;
};

function requireToken() {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    throw new Error("GITHUB_TOKEN is not set");
  }
  return token;
}

export function isGithubConfigured() {
  return Boolean(process.env.GITHUB_TOKEN?.trim());
}

export function githubRepoSlug() {
  return (
    process.env.GITHUB_REPO?.trim() ||
    process.env.STUDIO_GITHUB_REPO?.trim() ||
    "gotukapp/studio"
  );
}

export function githubBaseBranch() {
  return process.env.GITHUB_BASE_BRANCH?.trim() || "main";
}

export function githubEditBranch() {
  return process.env.GITHUB_EDIT_BRANCH?.trim() || "studio/edits";
}

function parseRepo(slug: string) {
  const [owner, repo] = slug.split("/");
  if (!owner || !repo) {
    throw new Error(`Invalid GITHUB_REPO "${slug}" (expected owner/name)`);
  }
  return { owner, repo };
}

async function gh<T>(
  path: string,
  init: RequestInit = {}
): Promise<
  { ok: true; status: number; data: T } | { ok: false; status: number; error: string }
> {
  const response = await fetch(`https://api.github.com${path}`, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${requireToken()}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "gotuk-studio",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...(init.headers || {}),
    },
  });
  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }
  if (!response.ok) {
    const message =
      data && typeof data === "object" && "message" in data
        ? String((data as { message: string }).message)
        : `GitHub API ${response.status}`;
    return { ok: false, status: response.status, error: message.slice(0, 400) };
  }
  return { ok: true, status: response.status, data: data as T };
}

function encodePath(path: string) {
  return path
    .split("/")
    .map((part) => encodeURIComponent(part))
    .join("/");
}

export function encodeBase64(text: string) {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(text, "utf8").toString("base64");
  }
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export function decodeBase64(b64: string) {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(b64, "base64").toString("utf8");
  }
  const binary = atob(b64);
  const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/** Paths the Studio agent may read/write. */
export function isEditablePath(path: string) {
  const normalized = path.replace(/^\/+/, "");
  if (!normalized || normalized.includes("..")) return false;
  const denied = [
    /^node_modules\//,
    /^\.git\//,
    /^\.data\//,
    /^migrations\//,
    /^wrangler\./,
    /^package-lock\.json$/,
    /^lib\/auth/,
    /^lib\/db/,
    /^lib\/github/,
    /^lib\/schema/,
    /^cursor\//,
    /^\.env/,
  ];
  if (denied.some((re) => re.test(normalized))) return false;

  const allowed = [
    /^content\//,
    /^components\/site\//,
    /^components\/ui\//,
    /^components\/chat-panel\.tsx$/,
    /^components\/studio-workspace\.tsx$/,
    /^components\/app-version\.tsx$/,
    /^app\//,
    /^public\/gotuk\//,
    /^lib\/site-/,
    /^lib\/prompts\.ts$/,
    /^lib\/seo\.ts$/,
    /^lib\/safe-urls\.ts$/,
    /^lib\/media-urls\.ts$/,
    /^lib\/types\.ts$/,
    /^lib\/utils\.ts$/,
    /^AGENTS\.md$/,
    /^README\.md$/,
  ];
  return allowed.some((re) => re.test(normalized));
}

export async function getRepoFile(
  path: string,
  branch = githubEditBranch()
): Promise<RepoFile | null> {
  const { owner, repo } = parseRepo(githubRepoSlug());
  const result = await gh<{
    type?: string;
    encoding?: string;
    content?: string;
    sha: string;
    path: string;
  }>(
    `/repos/${owner}/${repo}/contents/${encodePath(path)}?ref=${encodeURIComponent(branch)}`
  );
  if (!result.ok) {
    if (result.status === 404) return null;
    throw new Error(result.error);
  }
  if (result.data.type !== "file" || typeof result.data.content !== "string") {
    throw new Error(`${path} is not a file on ${branch}`);
  }
  const decoded =
    result.data.encoding === "base64"
      ? decodeBase64(result.data.content.replace(/\n/g, ""))
      : result.data.content;
  return { path: result.data.path, content: decoded, sha: result.data.sha };
}

export async function ensureEditBranch() {
  const { owner, repo } = parseRepo(githubRepoSlug());
  const edit = githubEditBranch();
  const base = githubBaseBranch();

  const existing = await gh<{ object: { sha: string } }>(
    `/repos/${owner}/${repo}/git/ref/heads/${encodePath(edit)}`
  );
  if (existing.ok) return { branch: edit, sha: existing.data.object.sha };

  const baseRef = await gh<{ object: { sha: string } }>(
    `/repos/${owner}/${repo}/git/ref/heads/${encodePath(base)}`
  );
  if (!baseRef.ok) {
    throw new Error(`Base branch ${base} not found: ${baseRef.error}`);
  }

  const created = await gh<{ object: { sha: string } }>(
    `/repos/${owner}/${repo}/git/refs`,
    {
      method: "POST",
      body: JSON.stringify({
        ref: `refs/heads/${edit}`,
        sha: baseRef.data.object.sha,
      }),
    }
  );
  if (!created.ok) {
    throw new Error(`Could not create branch ${edit}: ${created.error}`);
  }
  return { branch: edit, sha: created.data.object.sha };
}

export async function listEditableTree(
  branch = githubEditBranch()
): Promise<TreeEntry[]> {
  const { owner, repo } = parseRepo(githubRepoSlug());
  const ref = await gh<{ object: { sha: string } }>(
    `/repos/${owner}/${repo}/git/ref/heads/${encodePath(branch)}`
  );
  if (!ref.ok) throw new Error(ref.error);

  const commit = await gh<{ tree: { sha: string } }>(
    `/repos/${owner}/${repo}/git/commits/${ref.data.object.sha}`
  );
  if (!commit.ok) throw new Error(commit.error);

  const tree = await gh<{
    tree: Array<{ path?: string; type?: string; sha: string; size?: number }>;
  }>(
    `/repos/${owner}/${repo}/git/trees/${commit.data.tree.sha}?recursive=1`
  );
  if (!tree.ok) throw new Error(tree.error);

  return (tree.data.tree || [])
    .filter(
      (entry) =>
        entry.type === "blob" &&
        typeof entry.path === "string" &&
        isEditablePath(entry.path) &&
        (entry.size ?? 0) < 120_000
    )
    .map((entry) => ({
      path: entry.path as string,
      type: "blob" as const,
      sha: entry.sha,
      size: entry.size,
    }));
}

/** Load a batch of text files (skips binaries / oversized). */
export async function readRepoFiles(
  paths: string[],
  branch = githubEditBranch()
): Promise<RepoFile[]> {
  const unique = [...new Set(paths.filter(isEditablePath))].slice(0, 40);
  const files: RepoFile[] = [];
  for (const path of unique) {
    const file = await getRepoFile(path, branch);
    if (!file) continue;
    if (file.content.includes("\u0000")) continue;
    if (file.content.length > 100_000) continue;
    files.push(file);
  }
  return files;
}

export async function commitRepoFile(input: {
  path: string;
  content: string;
  message: string;
  branch?: string;
}): Promise<CommitResult> {
  return commitRepoFiles({
    files: [{ path: input.path, content: input.content }],
    message: input.message,
    branch: input.branch,
  });
}

/** Create one commit with many file updates via Git Data API. */
export async function commitRepoFiles(input: {
  files: Array<{ path: string; content: string }>;
  message: string;
  branch?: string;
}): Promise<CommitResult> {
  const branch = input.branch || githubEditBranch();
  const head = await ensureEditBranch();
  const { owner, repo } = parseRepo(githubRepoSlug());

  const files = input.files.filter((f) => isEditablePath(f.path));
  if (files.length === 0) {
    throw new Error("No editable files to commit");
  }

  const blobs: Array<{ path: string; sha: string; mode: string; type: string }> =
    [];
  for (const file of files) {
    const blob = await gh<{ sha: string }>(`/repos/${owner}/${repo}/git/blobs`, {
      method: "POST",
      body: JSON.stringify({
        content: encodeBase64(file.content),
        encoding: "base64",
      }),
    });
    if (!blob.ok) throw new Error(`blob ${file.path}: ${blob.error}`);
    blobs.push({
      path: file.path,
      sha: blob.data.sha,
      mode: "100644",
      type: "blob",
    });
  }

  const headCommit = await gh<{ tree: { sha: string }; sha: string }>(
    `/repos/${owner}/${repo}/git/commits/${head.sha}`
  );
  if (!headCommit.ok) throw new Error(headCommit.error);

  const tree = await gh<{ sha: string }>(`/repos/${owner}/${repo}/git/trees`, {
    method: "POST",
    body: JSON.stringify({
      base_tree: headCommit.data.tree.sha,
      tree: blobs,
    }),
  });
  if (!tree.ok) throw new Error(tree.error);

  const commit = await gh<{ sha: string; html_url: string }>(
    `/repos/${owner}/${repo}/git/commits`,
    {
      method: "POST",
      body: JSON.stringify({
        message: input.message,
        tree: tree.data.sha,
        parents: [headCommit.data.sha],
      }),
    }
  );
  if (!commit.ok) throw new Error(commit.error);

  const updated = await gh(`/repos/${owner}/${repo}/git/refs/heads/${encodePath(branch)}`, {
    method: "PATCH",
    body: JSON.stringify({ sha: commit.data.sha, force: false }),
  });
  if (!updated.ok) throw new Error(updated.error);

  return {
    branch,
    commitSha: commit.data.sha,
    htmlUrl: commit.data.html_url,
    paths: files.map((f) => f.path),
  };
}
