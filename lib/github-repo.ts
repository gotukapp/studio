/**
 * Server-side GitHub Contents API helpers.
 * Workers can't run `git clone`; we fetch files and commit via the API instead.
 */

export type RepoFile = {
  path: string;
  content: string;
  sha: string;
};

export type CommitResult = {
  path: string;
  branch: string;
  commitSha: string;
  htmlUrl: string;
  contentUrl: string;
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
): Promise<{ ok: true; status: number; data: T } | { ok: false; status: number; error: string }> {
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

/** Ensure edit branch exists (created from base when missing). */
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

export async function commitRepoFile(input: {
  path: string;
  content: string;
  message: string;
  branch?: string;
}): Promise<CommitResult> {
  const branch = input.branch || githubEditBranch();
  await ensureEditBranch();

  const { owner, repo } = parseRepo(githubRepoSlug());
  const existing = await getRepoFile(input.path, branch);

  const result = await gh<{
    content: { html_url: string; path: string; sha: string };
    commit: { sha: string; html_url: string };
  }>(`/repos/${owner}/${repo}/contents/${encodePath(input.path)}`, {
    method: "PUT",
    body: JSON.stringify({
      message: input.message,
      content: encodeBase64(input.content),
      branch,
      ...(existing ? { sha: existing.sha } : {}),
    }),
  });

  if (!result.ok) {
    throw new Error(result.error);
  }

  return {
    path: result.data.content.path,
    branch,
    commitSha: result.data.commit.sha,
    htmlUrl: result.data.commit.html_url,
    contentUrl: result.data.content.html_url,
  };
}

function encodeBase64(text: string) {
  // Workers + Node
  if (typeof Buffer !== "undefined") {
    return Buffer.from(text, "utf8").toString("base64");
  }
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function decodeBase64(b64: string) {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(b64, "base64").toString("utf8");
  }
  const binary = atob(b64);
  const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
