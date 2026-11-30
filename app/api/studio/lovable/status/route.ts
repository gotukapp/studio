import { requireSessionUser } from "@/lib/auth";
import { appOriginFromRequest } from "@/lib/email";
import {
  createStudioEmbedUrl,
  getLovableMessage,
  isLovableConfigured,
  lovableErrorMessage,
  lovablePreviewUrl,
} from "@/lib/lovable";
import { getLovableProjectForUser } from "@/lib/lovable-projects";

export async function GET(request: Request) {
  const user = await requireSessionUser(request);
  if (user instanceof Response) return user;

  if (!isLovableConfigured()) {
    return Response.json(
      { configured: false, status: "error", error: "LOVABLE_API_KEY missing" },
      { status: 400, headers: { "cache-control": "private, no-store" } }
    );
  }

  const url = new URL(request.url);
  const messageId = url.searchParams.get("messageId")?.trim();
  const threadId = url.searchParams.get("threadId")?.trim() || undefined;
  if (!messageId) {
    return Response.json(
      { error: "messageId is required" },
      { status: 400, headers: { "cache-control": "private, no-store" } }
    );
  }

  const row = await getLovableProjectForUser(user.id);
  if (!row) {
    return Response.json(
      { error: "No Lovable project for this account" },
      { status: 404, headers: { "cache-control": "private, no-store" } }
    );
  }

  try {
    const message = await getLovableMessage(row.project_id, messageId, {
      threadId,
      waitSeconds: 25,
    });

    const ai = message.response;
    const status = ai?.status || message.status || "pending";
    const terminal = ["completed", "stopped", "error", "awaiting_input"].includes(
      status
    );
    const assistantText =
      ai?.content?.trim() ||
      (message.role === "assistant" ? message.content?.trim() : "") ||
      null;
    const errorText = ai?.error?.message || message.error?.message || null;

    let embedUrl: string | null = null;
    let embedExpiresAt: string | null = null;
    if (terminal && status !== "error") {
      const origin = (() => {
        try {
          return appOriginFromRequest(request);
        } catch {
          return new URL(request.url).origin;
        }
      })();
      const embed = await createStudioEmbedUrl(row.project_id, origin);
      embedUrl = embed.embedUrl;
      embedExpiresAt = embed.expiresAt;
    }

    return Response.json(
      {
        configured: true,
        mode: "lovable",
        status,
        terminal,
        projectId: row.project_id,
        messageId,
        threadId,
        assistantMessage: assistantText,
        previewUrl: lovablePreviewUrl(row.project_id),
        embedUrl,
        embedExpiresAt,
        error: errorText,
      },
      { headers: { "cache-control": "private, no-store" } }
    );
  } catch (error) {
    console.error("Lovable status poll failed", error);
    return Response.json(
      { error: lovableErrorMessage(error) },
      {
        status: 502,
        headers: { "cache-control": "private, no-store" },
      }
    );
  }
}
