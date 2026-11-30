import { requireSessionUser } from "@/lib/auth";
import { appOriginFromRequest } from "@/lib/email";
import {
  createGotukLovableProject,
  createStudioEmbedUrl,
  isLovableConfigured,
  lovableErrorMessage,
  lovablePreviewUrl,
  sendLovableChat,
  waitLovableTurn,
} from "@/lib/lovable";
import {
  getLovableProjectForUser,
  saveLovableProject,
} from "@/lib/lovable-projects";
import { checkRateLimit } from "@/lib/rate-limit";

const MAX_BODY_BYTES = 40_000;
const MAX_MESSAGE_CHARS = 8_000;

function parentOrigin(request: Request) {
  try {
    return appOriginFromRequest(request);
  } catch {
    return new URL(request.url).origin;
  }
}

export async function GET(request: Request) {
  const user = await requireSessionUser(request);
  if (user instanceof Response) return user;

  if (!isLovableConfigured()) {
    return Response.json(
      {
        configured: false,
        mode: "mock",
        projectId: null,
        previewUrl: null,
        embedUrl: null,
        assistantMessage:
          "Lovable ainda não está configurado. Define LOVABLE_API_KEY (Business/Enterprise) e opcionalmente LOVABLE_WORKSPACE_ID.",
      },
      { headers: { "cache-control": "private, no-store" } }
    );
  }

  try {
    let row = await getLovableProjectForUser(user.id);
    let pendingMessageId: string | null = null;

    if (!row) {
      const created = await createGotukLovableProject();
      await saveLovableProject({
        userId: user.id,
        workspaceId: created.workspaceId,
        projectId: created.projectId,
      });
      row = {
        user_id: user.id,
        workspace_id: created.workspaceId,
        project_id: created.projectId,
        created_at: new Date().toISOString(),
      };
      pendingMessageId = created.messageId;

      if (created.messageId) {
        try {
          const turn = await waitLovableTurn(
            created.projectId,
            created.messageId,
            undefined,
            45_000
          );
          if (["completed", "stopped", "awaiting_input"].includes(turn.status)) {
            pendingMessageId = null;
          }
        } catch {
          // Client will poll /status if still pending.
        }
      }
    }

    const embed = await createStudioEmbedUrl(
      row.project_id,
      parentOrigin(request)
    );

    return Response.json(
      {
        configured: true,
        mode: "lovable",
        projectId: row.project_id,
        previewUrl: lovablePreviewUrl(row.project_id),
        embedUrl: embed.embedUrl,
        embedExpiresAt: embed.expiresAt,
        pendingMessageId,
        assistantMessage: pendingMessageId
          ? "A criar o site GoTuk no Lovable… o preview atualiza quando o primeiro build terminar."
          : "Projeto Lovable pronto. Pede alterações no chat — o preview à direita atualiza.",
      },
      { headers: { "cache-control": "private, no-store" } }
    );
  } catch (error) {
    console.error("Lovable studio bootstrap failed", error);
    return Response.json(
      { error: lovableErrorMessage(error), configured: true },
      {
        status: 502,
        headers: { "cache-control": "private, no-store" },
      }
    );
  }
}

export async function POST(request: Request) {
  const user = await requireSessionUser(request);
  if (user instanceof Response) return user;

  const limited = await checkRateLimit(`lovable:${user.id}`, 12);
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
    return Response.json({ error: "Request body too large" }, { status: 413 });
  }

  let body: {
    message?: string;
    attachments?: Array<{ url: string; name?: string; contentType?: string }>;
  };
  try {
    body = JSON.parse(rawBody) as typeof body;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  const attachments = Array.isArray(body.attachments) ? body.attachments : [];
  if (!message && attachments.length === 0) {
    return Response.json({ error: "prompt is empty" }, { status: 400 });
  }
  if (message.length > MAX_MESSAGE_CHARS) {
    return Response.json({ error: "Message too long" }, { status: 400 });
  }

  if (!isLovableConfigured()) {
    return Response.json(
      {
        configured: false,
        mode: "mock",
        status: "completed",
        assistantMessage:
          "Modo local sem LOVABLE_API_KEY — o pedido foi recebido, mas não há projeto Lovable para editar. Configura a chave e recarrega o Studio.",
        embedUrl: null,
        previewUrl: null,
      },
      { headers: { "cache-control": "private, no-store" } }
    );
  }

  try {
    let row = await getLovableProjectForUser(user.id);
    if (!row) {
      const created = await createGotukLovableProject();
      await saveLovableProject({
        userId: user.id,
        workspaceId: created.workspaceId,
        projectId: created.projectId,
      });
      row = {
        user_id: user.id,
        workspace_id: created.workspaceId,
        project_id: created.projectId,
        created_at: new Date().toISOString(),
      };
      if (created.messageId) {
        try {
          await waitLovableTurn(
            created.projectId,
            created.messageId,
            undefined,
            45_000
          );
        } catch {
          /* continue into user turn */
        }
      }
    }

    const attachmentNote =
      attachments.length > 0
        ? `\n\n(Attached ${attachments.length} reference file(s) in Studio: ${attachments
            .map((a) => a.name || a.url)
            .join(", ")}. Use these as visual references.)`
        : "";

    const sent = await sendLovableChat(
      row.project_id,
      (message ||
        "Update the site using the attached reference image(s).") +
        attachmentNote
    );

    const completion = await waitLovableTurn(
      row.project_id,
      sent.message_id,
      sent.thread_id,
      50_000
    );

    if (completion.status === "timeout") {
      return Response.json(
        {
          configured: true,
          mode: "lovable",
          status: "pending",
          projectId: row.project_id,
          messageId: sent.message_id,
          threadId: sent.thread_id,
          previewUrl: lovablePreviewUrl(row.project_id),
        },
        { headers: { "cache-control": "private, no-store" } }
      );
    }

    const embed = await createStudioEmbedUrl(
      row.project_id,
      parentOrigin(request)
    );

    return Response.json(
      {
        configured: true,
        mode: "lovable",
        status: completion.status,
        projectId: row.project_id,
        messageId: sent.message_id,
        threadId: sent.thread_id,
        assistantMessage:
          completion.content?.trim() ||
          (completion.status === "completed"
            ? "Atualizei o projeto Lovable."
            : `Estado: ${completion.status}`),
        previewUrl: lovablePreviewUrl(row.project_id),
        embedUrl: embed.embedUrl,
        embedExpiresAt: embed.expiresAt,
        completionReason: completion.completion_reason,
        error: completion.error ?? null,
      },
      { headers: { "cache-control": "private, no-store" } }
    );
  } catch (error) {
    console.error("Lovable studio chat failed", error);
    return Response.json(
      { error: lovableErrorMessage(error) },
      {
        status: 502,
        headers: { "cache-control": "private, no-store" },
      }
    );
  }
}
