const LOVABLE_API = "https://api.lovable.dev";
const LOVABLE_VERSION = "2026-09-11";

export const GOTUK_LOVABLE_BOOTSTRAP = `Build a polished marketing website for GoTuk (https://gotuk.pt): Lisbon on-demand electric tuk-tuk mobility.

Requirements:
- Brand name "GoTuk" must be the hero-level signal on the first viewport (not just nav text).
- Portuguese (default) and English; clear language switch.
- Pages: Home, GoTukers, Guides, About, Contact.
- Real product copy for Lisbon mobility/tourism — no lorem ipsum.
- SEO-friendly titles, meta descriptions, and sensible heading structure.
- Full-bleed hero atmosphere with a real visual of tuk-tuk / Lisbon streets feel (not abstract purple gradients).
- Clean one-job sections; avoid card grids in the hero and avoid generic AI-startup styling.
- Mobile and desktop layouts that load cleanly.`;

export type LovableFileInput = {
  name: string;
  data: ArrayBuffer;
  type: string;
};

export type LovableCompletion = {
  status: string;
  content: string;
  message_id?: string;
  completion_reason?: string;
  error?: string;
};

type Json = Record<string, unknown>;

function apiKey() {
  const key = process.env.LOVABLE_API_KEY?.trim();
  if (!key) {
    throw new Error(
      "LOVABLE_API_KEY is not set. Add a Lovable workspace API key (Business/Enterprise)."
    );
  }
  return key;
}

export function isLovableConfigured() {
  return Boolean(process.env.LOVABLE_API_KEY?.trim());
}

async function lovableFetch<T>(
  path: string,
  init: RequestInit & { query?: Record<string, string | undefined> } = {}
): Promise<T> {
  const url = new URL(path.startsWith("http") ? path : `${LOVABLE_API}${path}`);
  if (init.query) {
    for (const [key, value] of Object.entries(init.query)) {
      if (value != null && value !== "") url.searchParams.set(key, value);
    }
  }
  const { query: _q, ...rest } = init;
  const response = await fetch(url, {
    ...rest,
    headers: {
      Accept: "application/json",
      "Lovable-API-Key": apiKey(),
      "Lovable-Version": LOVABLE_VERSION,
      ...(rest.body ? { "Content-Type": "application/json" } : {}),
      ...(rest.headers || {}),
    },
  });
  const text = await response.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = { message: text };
    }
  }
  if (!response.ok) {
    const err = body as {
      detail?: string;
      message?: string;
      title?: string;
      type?: string;
    } | null;
    throw new Error(
      (
        err?.detail ||
        err?.message ||
        err?.title ||
        `Lovable API ${response.status}`
      ).slice(0, 400)
    );
  }
  return body as T;
}

export function lovablePreviewUrl(projectId: string) {
  return `https://id-preview--${projectId}.lovable.app`;
}

export async function resolveLovableWorkspaceId() {
  const fromEnv = process.env.LOVABLE_WORKSPACE_ID?.trim();
  if (fromEnv) return fromEnv;

  const page = await lovableFetch<{
    workspaces?: Array<{ id: string }>;
    data?: Array<{ id: string }>;
  }>("/v1/workspaces", { method: "GET", query: { limit: "20" } });

  const first = page.workspaces?.[0] || page.data?.[0];
  if (!first?.id) {
    throw new Error("No Lovable workspace available for this API key");
  }
  return first.id;
}

export async function createGotukLovableProject() {
  const workspaceId = await resolveLovableWorkspaceId();
  const project = await lovableFetch<{
    id?: string;
    message_id?: string;
    workspace_id?: string;
  }>(`/v1/workspaces/${encodeURIComponent(workspaceId)}/projects`, {
    method: "POST",
    body: JSON.stringify({
      description: "GoTuk marketing site edited from Studio",
      display_name: "GoTuk website",
      initial_message: GOTUK_LOVABLE_BOOTSTRAP,
    }),
  });

  if (!project.id) {
    throw new Error("Lovable createProject returned no project id");
  }
  return {
    workspaceId: project.workspace_id || workspaceId,
    projectId: project.id,
    messageId: project.message_id ?? null,
  };
}

export async function createStudioEmbedUrl(
  projectId: string,
  parentOrigin: string
) {
  if (!/^https:\/\//i.test(parentOrigin)) {
    return {
      embedUrl: lovablePreviewUrl(projectId),
      expiresAt: null as string | null,
      kind: "preview" as const,
    };
  }
  try {
    const embed = await lovableFetch<{
      embed_url: string;
      expires_at: string;
    }>(`/v1/projects/${encodeURIComponent(projectId)}/embed-url`, {
      method: "POST",
      body: JSON.stringify({ parent_origin: parentOrigin }),
    });
    return {
      embedUrl: embed.embed_url,
      expiresAt: embed.expires_at,
      kind: "embed" as const,
    };
  } catch (error) {
    console.warn("Lovable createEmbedUrl failed", lovableErrorMessage(error));
    return {
      embedUrl: lovablePreviewUrl(projectId),
      expiresAt: null as string | null,
      kind: "preview" as const,
    };
  }
}

export async function sendLovableChat(
  projectId: string,
  message: string,
  files?: LovableFileInput[]
) {
  // Prefer public HTTPS file URLs when available; for local/private media we
  // only send the text prompt (Studio still stores uploads on our side).
  void files;
  return lovableFetch<{
    message_id: string;
    thread_id: string;
    status: string;
  }>("/v1/messages", {
    method: "POST",
    body: JSON.stringify({
      project_id: projectId,
      message,
    }),
  });
}

export async function getLovableMessage(
  projectId: string,
  messageId: string,
  options?: { threadId?: string; waitSeconds?: number }
) {
  return lovableFetch<{
    message_id: string;
    role: string;
    status: string;
    content: string;
    error?: { message?: string; code?: string };
    response?: {
      message_id: string;
      status: string;
      content: string;
      error?: { message?: string; code?: string };
    };
  }>(`/v1/messages/${encodeURIComponent(messageId)}`, {
    method: "GET",
    query: {
      project_id: projectId,
      thread_id: options?.threadId,
      wait_seconds:
        options?.waitSeconds != null ? String(options.waitSeconds) : undefined,
    },
  });
}

export async function waitLovableTurn(
  projectId: string,
  messageId: string,
  threadId?: string,
  timeoutMs = 55_000
): Promise<LovableCompletion> {
  const deadline = Date.now() + timeoutMs;
  let last: Json | null = null;

  while (Date.now() < deadline) {
    const remaining = Math.max(1, Math.ceil((deadline - Date.now()) / 1000));
    const waitSeconds = Math.min(25, remaining);
    const message = await getLovableMessage(projectId, messageId, {
      threadId,
      waitSeconds,
    });
    last = message as unknown as Json;

    const ai = message.response;
    const status = ai?.status || message.status;
    if (["completed", "stopped", "error", "awaiting_input"].includes(status)) {
      return {
        status,
        content:
          (ai?.content || (message.role === "assistant" ? message.content : ""))
            ?.trim() || "",
        message_id: ai?.message_id || message.message_id,
        error: ai?.error?.message || message.error?.message,
      };
    }
  }

  return {
    status: "timeout",
    content: "",
    error: last
      ? "Timed out waiting for Lovable"
      : "No response from Lovable",
  };
}

export function lovableErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message.slice(0, 400);
  return "Lovable request failed";
}

export async function filesFromAttachmentUrls(
  request: Request,
  attachments: Array<{ url: string; name?: string; contentType?: string }>
): Promise<LovableFileInput[]> {
  const origin = new URL(request.url).origin;
  const files: LovableFileInput[] = [];
  for (const item of attachments.slice(0, 4)) {
    const absolute = item.url.startsWith("http")
      ? item.url
      : new URL(item.url, origin).toString();
    const response = await fetch(absolute);
    if (!response.ok) continue;
    const data = await response.arrayBuffer();
    const type =
      item.contentType ||
      response.headers.get("content-type") ||
      "application/octet-stream";
    const name =
      item.name ||
      absolute.split("/").pop()?.split("?")[0] ||
      "attachment.bin";
    files.push({ name, data, type });
  }
  return files;
}
