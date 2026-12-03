import { sql } from "@/lib/db";

type AgentSessionRow = {
  user_id: string;
  session_id: string;
  continuation_token: string;
};

export function isStudioAgentConfigured() {
  return Boolean(process.env.STUDIO_AGENT_URL?.trim());
}

function agentBaseUrl() {
  const raw = process.env.STUDIO_AGENT_URL?.trim();
  if (!raw) throw new Error("STUDIO_AGENT_URL is not set");
  return raw.replace(/\/$/, "");
}

function agentHeaders() {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };
  const token = process.env.STUDIO_AGENT_TOKEN?.trim();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function getStoredSession(userId: string) {
  const rows = await sql<AgentSessionRow>(
    `select user_id, session_id, continuation_token
     from studio_agent_sessions
     where user_id = $1
     limit 1`,
    [userId]
  );
  return rows[0] ?? null;
}

async function saveSession(
  userId: string,
  sessionId: string,
  continuationToken: string
) {
  await sql(
    `insert into studio_agent_sessions (user_id, session_id, continuation_token, updated_at)
     values ($1, $2, $3, datetime('now'))
     on conflict (user_id) do update set
       session_id = excluded.session_id,
       continuation_token = excluded.continuation_token,
       updated_at = datetime('now')`,
    [userId, sessionId, continuationToken]
  );
}

type StartResponse = {
  ok?: boolean;
  sessionId?: string;
  continuationToken?: string;
  error?: string;
  message?: string;
};

/**
 * Send one Studio chat turn to the hosted Agent SDK coder (full Grok/cloud env).
 * Returns the assistant text once the turn finishes (or a timeout note).
 */
export async function runStudioAgentTurn(input: {
  userId: string;
  message: string;
  timeoutMs?: number;
}) {
  const base = agentBaseUrl();
  const timeoutMs = input.timeoutMs ?? 120_000;
  const stored = await getStoredSession(input.userId);

  let sessionId = stored?.session_id;
  let continuationToken = stored?.continuation_token;

  if (!sessionId || !continuationToken) {
    const started = await fetch(`${base}/v1/session`, {
      method: "POST",
      headers: agentHeaders(),
      body: JSON.stringify({
        message: input.message,
        title: "GoTuk Studio",
      }),
    });
    const body = (await started.json()) as StartResponse;
    if (!started.ok || !body.sessionId || !body.continuationToken) {
      throw new Error(
        body.message || body.error || `Agent session create failed (${started.status})`
      );
    }
    sessionId = body.sessionId;
    continuationToken = body.continuationToken;
    await saveSession(input.userId, sessionId, continuationToken);
  } else {
    const follow = await fetch(
      `${base}/v1/session/${encodeURIComponent(sessionId)}`,
      {
        method: "POST",
        headers: agentHeaders(),
        body: JSON.stringify({
          continuationToken,
          message: input.message,
        }),
      }
    );
    const body = (await follow.json()) as StartResponse & {
      continuationToken?: string;
    };
    if (follow.status === 409) {
      // Stale token — start a fresh session.
      await sql(`delete from studio_agent_sessions where user_id = $1`, [
        input.userId,
      ]);
      return runStudioAgentTurn(input);
    }
    if (!follow.ok) {
      throw new Error(
        body.message || body.error || `Agent follow-up failed (${follow.status})`
      );
    }
    if (body.continuationToken) {
      continuationToken = body.continuationToken;
      await saveSession(input.userId, sessionId, continuationToken);
    }
  }

  const assistant = await waitForAssistantText(base, sessionId, timeoutMs);
  return {
    mode: "agent" as const,
    sessionId,
    assistantMessage:
      assistant ||
      "O agente está a trabalhar no repositório (Cloud Agent). Volta a perguntar pelo estado da branch/PR daqui a pouco.",
  };
}

async function waitForAssistantText(
  base: string,
  sessionId: string,
  timeoutMs: number
) {
  const deadline = Date.now() + timeoutMs;
  let startIndex = 0;
  let lastText = "";

  while (Date.now() < deadline) {
    const url = `${base}/v1/session/${encodeURIComponent(sessionId)}/stream?startIndex=${startIndex}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.min(25_000, deadline - Date.now()));
    try {
      const response = await fetch(url, {
        headers: agentHeaders(),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) {
        await new Promise((r) => setTimeout(r, 1500));
        continue;
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (Date.now() < deadline) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          let event: {
            type?: string;
            index?: number;
            text?: string;
            message?: { role?: string; content?: string };
          };
          try {
            event = JSON.parse(trimmed) as typeof event;
          } catch {
            continue;
          }
          if (typeof event.index === "number") {
            startIndex = Math.max(startIndex, event.index + 1);
          }
          const type = event.type || "";
          if (
            type.includes("assistant") ||
            type === "message" ||
            type === "turn.completed"
          ) {
            const text =
              event.text ||
              event.message?.content ||
              (typeof (event as { content?: string }).content === "string"
                ? (event as { content: string }).content
                : "");
            if (text?.trim()) lastText = text.trim();
          }
          if (type === "turn.completed" || type === "session.waiting") {
            await reader.cancel().catch(() => undefined);
            return lastText;
          }
        }
      }
    } catch {
      // timeout / abort — retry until deadline
    } finally {
      clearTimeout(timer);
    }
  }
  return lastText;
}
