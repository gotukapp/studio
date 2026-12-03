import OpenAI from "openai";
import { requireSessionUser } from "@/lib/auth";
import {
  commitRepoFile,
  ensureEditBranch,
  getRepoFile,
  githubEditBranch,
  githubRepoSlug,
  isGithubConfigured,
} from "@/lib/github-repo";
import { mockEditContent } from "@/lib/mock-generate";
import { buildResponsesEditInput } from "@/lib/openai-edit-input";
import { SYSTEM_PROMPT } from "@/lib/prompts";
import { checkRateLimit } from "@/lib/rate-limit";
import { sanitizeSiteContent } from "@/lib/safe-urls";
import { getDefaultContent } from "@/lib/site-content";
import type { SiteContent } from "@/lib/site-types";
import {
  isStudioAgentConfigured,
  runStudioAgentTurn,
} from "@/lib/studio-agent-client";

const SITE_JSON_PATH = "content/site.json";

const MAX_BODY_BYTES = 180_000;
const MAX_MESSAGES = 12;
const MAX_MESSAGE_CHARS = 4_000;

type ChatRole = "user" | "assistant";

type GenerateAttachment = {
  url: string;
  contentType?: string;
  name?: string;
};

type GenerateRequest = {
  messages: Array<{
    role: ChatRole;
    content: string;
    attachments?: GenerateAttachment[];
  }>;
  content?: SiteContent;
};

function extractJson(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new Error("Model did not return JSON");
  }
}

function looksLikeSiteContent(value: unknown): value is SiteContent {
  if (!value || typeof value !== "object") return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.brand === "object" &&
    typeof obj.seo === "object" &&
    typeof obj.home === "object" &&
    typeof obj.gotukers === "object"
  );
}

function openaiErrorMessage(error: unknown) {
  if (!(error instanceof Error)) return "OpenAI request failed";
  const anyErr = error as Error & {
    status?: number;
    error?: { message?: string };
    message?: string;
  };
  return (
    anyErr.error?.message ||
    anyErr.message ||
    "OpenAI request failed"
  ).slice(0, 300);
}

async function generateWithOpenAI(
  messages: GenerateRequest["messages"],
  current: SiteContent
) {
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const model = process.env.OPENAI_MODEL || "gpt-6-luna";

  // gpt-6-luna is a reasoning model — use Responses API with effort "none"
  // so JSON edits stay fast and Chat Completions quirks are avoided.
  const response = await client.responses.create({
    model,
    reasoning: { effort: "none" },
    instructions: SYSTEM_PROMPT,
    text: { format: { type: "json_object" } },
    input: buildResponsesEditInput(messages, current),
  });

  const raw = response.output_text?.trim() || "{}";
  const parsed = extractJson(raw) as {
    assistantMessage?: string;
    content?: unknown;
  };

  const next = looksLikeSiteContent(parsed.content) ? parsed.content : current;
  return {
    content: sanitizeSiteContent(next),
    assistantMessage:
      parsed.assistantMessage?.trim() ||
      "Atualizei o conteúdo do site com base no teu pedido.",
    mode: "openai" as const,
  };
}

export async function POST(request: Request) {
  const user = await requireSessionUser(request);
  if (user instanceof Response) return user;

  const limited = await checkRateLimit(`generate:${user.id}`);
  if (!limited.ok) {
    return Response.json(
      { error: "Too many requests. Try again shortly." },
      {
        status: 429,
        headers: {
          "retry-after": String(limited.retryAfterSec),
          "cache-control": "private, no-store",
        },
      }
    );
  }

  const rawBody = await request.text();
  if (rawBody.length > MAX_BODY_BYTES) {
    return Response.json(
      { error: "Request body too large" },
      { status: 413 }
    );
  }

  let body: GenerateRequest;
  try {
    body = JSON.parse(rawBody) as GenerateRequest;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return Response.json({ error: "messages are required" }, { status: 400 });
  }
  if (body.messages.length > MAX_MESSAGES) {
    return Response.json(
      { error: `At most ${MAX_MESSAGES} messages allowed` },
      { status: 400 }
    );
  }

  for (const message of body.messages) {
    if (
      !message ||
      (message.role !== "user" && message.role !== "assistant") ||
      typeof message.content !== "string" ||
      message.content.length > MAX_MESSAGE_CHARS
    ) {
      return Response.json({ error: "Invalid message payload" }, { status: 400 });
    }
    if (message.attachments) {
      if (!Array.isArray(message.attachments) || message.attachments.length > 4) {
        return Response.json(
          { error: "At most 4 attachments per message" },
          { status: 400 }
        );
      }
      for (const file of message.attachments) {
        if (
          !file ||
          typeof file.url !== "string" ||
          !(
            file.url.startsWith("/api/media/uploads/") ||
            file.url.startsWith("/gotuk/") ||
            /^https:\/\//i.test(file.url)
          )
        ) {
          return Response.json(
            { error: "Invalid attachment URL" },
            { status: 400 }
          );
        }
      }
    }
  }

  const latestUser = [...body.messages]
    .reverse()
    .find((m) => m.role === "user");
  const latest = latestUser?.content ?? "";
  const latestAttachments = latestUser?.attachments ?? [];
  if (!latest.trim() && latestAttachments.length === 0) {
    return Response.json({ error: "prompt is empty" }, { status: 400 });
  }

  // Preferred path: full Grok/Agent SDK env (Cloud Agents on the repo).
  if (isStudioAgentConfigured()) {
    try {
      const attachmentNote =
        latestAttachments.length > 0
          ? `\n\nAttachments: ${latestAttachments.map((a) => a.url).join(", ")}`
          : "";
      const agent = await runStudioAgentTurn({
        userId: user.id,
        message: (latest || "Continue the website edit.") + attachmentNote,
      });
      return Response.json(
        {
          mode: agent.mode,
          assistantMessage: agent.assistantMessage,
          // Keep current browser preview until the Cloud Agent PR is merged/deployed.
          content: sanitizeSiteContent(
            looksLikeSiteContent(body.content)
              ? body.content
              : getDefaultContent()
          ),
          sessionId: agent.sessionId,
        },
        { headers: { "cache-control": "private, no-store" } }
      );
    } catch (error) {
      console.error("Studio agent turn failed", error);
      return Response.json(
        {
          error: `Studio agent failed: ${
            error instanceof Error ? error.message.slice(0, 300) : "unknown"
          }`,
        },
        {
          status: 502,
          headers: { "cache-control": "private, no-store" },
        }
      );
    }
  }

  let current = sanitizeSiteContent(
    looksLikeSiteContent(body.content) ? body.content : getDefaultContent()
  );

  // Fallback: GitHub Contents API pull/edit/push of content/site.json.
  // When GitHub is configured, prefer the file on the edit branch as source of truth.
  let gitBase: { branch: string; sha?: string } | null = null;
  if (isGithubConfigured()) {
    try {
      await ensureEditBranch();
      const remote = await getRepoFile(SITE_JSON_PATH, githubEditBranch());
      if (remote) {
        const parsed = JSON.parse(remote.content) as unknown;
        if (looksLikeSiteContent(parsed)) {
          current = sanitizeSiteContent(parsed);
          gitBase = { branch: githubEditBranch(), sha: remote.sha };
        }
      } else {
        gitBase = { branch: githubEditBranch() };
      }
    } catch (error) {
      console.warn("GitHub pull skipped", error);
    }
  }

  let result: {
    content: SiteContent;
    assistantMessage: string;
    mode: "openai" | "mock" | "github";
  };

  if (!process.env.OPENAI_API_KEY) {
    const mock = mockEditContent(
      latest || "update image",
      current,
      latestAttachments
    );
    result = {
      content: sanitizeSiteContent(mock.content),
      assistantMessage: mock.assistantMessage,
      mode: "mock",
    };
  } else {
    try {
      const generated = await generateWithOpenAI(body.messages, current);
      result = {
        content: generated.content,
        assistantMessage: generated.assistantMessage,
        mode: "openai",
      };
    } catch (error) {
      console.error("OpenAI generate failed", error);
      return Response.json(
        {
          error: `AI edit failed: ${openaiErrorMessage(error)}`,
        },
        {
          status: 502,
          headers: { "cache-control": "private, no-store" },
        }
      );
    }
  }

  let git:
    | {
        repo: string;
        branch: string;
        path: string;
        commitSha: string;
        htmlUrl: string;
      }
    | undefined;
  let gitError: string | undefined;

  if (isGithubConfigured()) {
    try {
      const commit = await commitRepoFile({
        path: SITE_JSON_PATH,
        content: `${JSON.stringify(result.content, null, 2)}\n`,
        message: `studio: ${latest.slice(0, 72) || "content update"}`,
        branch: gitBase?.branch || githubEditBranch(),
      });
      git = {
        repo: githubRepoSlug(),
        branch: commit.branch,
        path: commit.paths[0] || SITE_JSON_PATH,
        commitSha: commit.commitSha,
        htmlUrl: commit.htmlUrl,
      };
      result = { ...result, mode: "github" };
      result.assistantMessage = `${result.assistantMessage} Pushed to ${commit.branch} (${commit.commitSha.slice(0, 7)}).`;
    } catch (error) {
      console.error("GitHub push failed", error);
      gitError =
        error instanceof Error ? error.message.slice(0, 300) : "GitHub push failed";
    }
  }

  return Response.json(
    { ...result, git, gitError },
    { headers: { "cache-control": "private, no-store" } }
  );
}
