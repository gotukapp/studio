"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AppVersion } from "@/components/app-version";
import { ChatPanel } from "@/components/chat-panel";
import type { ChatAttachment, ChatMessage } from "@/lib/types";

function createId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `msg-${Math.random().toString(36).slice(2, 10)}`;
}

type LovableBootstrap = {
  configured?: boolean;
  mode?: string;
  projectId?: string | null;
  previewUrl?: string | null;
  embedUrl?: string | null;
  pendingMessageId?: string | null;
  assistantMessage?: string;
  error?: string;
};

type LovableTurn = {
  configured?: boolean;
  mode?: string;
  status?: string;
  terminal?: boolean;
  projectId?: string;
  messageId?: string;
  threadId?: string;
  assistantMessage?: string | null;
  previewUrl?: string | null;
  embedUrl?: string | null;
  error?: string | null;
};

async function pollUntilDone(
  messageId: string,
  threadId: string | undefined,
  onTick?: (data: LovableTurn) => void
) {
  const started = Date.now();
  while (Date.now() - started < 10 * 60_000) {
    const params = new URLSearchParams({ messageId });
    if (threadId) params.set("threadId", threadId);
    const response = await fetch(`/api/studio/lovable/status?${params}`);
    const data = (await response.json()) as LovableTurn;
    onTick?.(data);
    if (!response.ok) {
      throw new Error(data.error || "Failed to poll Lovable status");
    }
    if (data.terminal) return data;
  }
  throw new Error("Timed out waiting for Lovable");
}

export function StudioWorkspace({
  viewer,
}: {
  viewer: { name: string; email: string };
}) {
  const router = useRouter();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: createId(),
      role: "assistant",
      content:
        "A carregar o Studio Lovable… o preview à direita mostra o site gerado no Lovable.",
    },
  ]);
  const [error, setError] = useState<string | null>(null);
  const [modeLabel, setModeLabel] = useState<string | undefined>();
  const [isGenerating, setIsGenerating] = useState(false);
  const [bootstrapping, setBootstrapping] = useState(true);
  const [embedUrl, setEmbedUrl] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [projectId, setProjectId] = useState<string | null>(null);

  const applyPreview = useCallback((data: {
    embedUrl?: string | null;
    previewUrl?: string | null;
    projectId?: string | null;
  }) => {
    if (data.projectId) setProjectId(data.projectId);
    if (data.embedUrl) setEmbedUrl(data.embedUrl);
    else if (data.previewUrl) setEmbedUrl(data.previewUrl);
    if (data.previewUrl) setPreviewUrl(data.previewUrl);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setBootstrapping(true);
      setError(null);
      try {
        const response = await fetch("/api/studio/lovable");
        const data = (await response.json()) as LovableBootstrap;
        if (cancelled) return;
        if (!response.ok) throw new Error(data.error || "Bootstrap failed");

        setModeLabel(
          data.mode === "lovable"
            ? "Lovable"
            : data.mode === "mock"
              ? "Mock (no key)"
              : data.mode
        );
        applyPreview(data);
        if (data.assistantMessage) {
          setMessages([
            {
              id: createId(),
              role: "assistant",
              content: data.assistantMessage,
            },
          ]);
        }

        if (data.pendingMessageId) {
          setIsGenerating(true);
          const done = await pollUntilDone(data.pendingMessageId, undefined);
          if (cancelled) return;
          applyPreview(done);
          if (done.assistantMessage) {
            setMessages((prev) => [
              ...prev,
              {
                id: createId(),
                role: "assistant",
                content: done.assistantMessage as string,
              },
            ]);
          }
          if (done.error) setError(done.error);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Bootstrap failed");
        }
      } finally {
        if (!cancelled) {
          setBootstrapping(false);
          setIsGenerating(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [applyPreview]);

  async function handleSend(prompt: string, attachments: ChatAttachment[] = []) {
    const userMessage: ChatMessage = {
      id: createId(),
      role: "user",
      content: prompt,
      attachments: attachments.length ? attachments : undefined,
    };
    setMessages((prev) => [...prev, userMessage]);
    setIsGenerating(true);
    setError(null);

    try {
      const response = await fetch("/api/studio/lovable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: prompt,
          attachments: attachments.map(({ url, contentType, name }) => ({
            url,
            contentType,
            name,
          })),
        }),
      });
      const data = (await response.json()) as LovableTurn;
      if (!response.ok && data.status !== "pending") {
        throw new Error(data.error || "Lovable request failed");
      }

      setModeLabel(
        data.mode === "lovable"
          ? "Lovable"
          : data.mode === "mock"
            ? "Mock (no key)"
            : modeLabel
      );

      let finalTurn = data;
      if (data.status === "pending" && data.messageId) {
        finalTurn = await pollUntilDone(data.messageId, data.threadId, (tick) => {
          if (tick.embedUrl || tick.previewUrl) applyPreview(tick);
        });
      }

      applyPreview(finalTurn);
      setMessages((prev) => [
        ...prev,
        {
          id: createId(),
          role: "assistant",
          content:
            finalTurn.assistantMessage ||
            (finalTurn.status === "completed"
              ? "Projeto atualizado no Lovable."
              : `Estado Lovable: ${finalTurn.status || "unknown"}`),
        },
      ]);
      if (finalTurn.error) setError(finalTurn.error);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <div className="flex h-dvh min-h-screen flex-col overflow-hidden bg-[#f3f1ea]">
      <header className="flex shrink-0 items-center justify-between border-b border-black/10 px-4 py-3 md:px-6">
        <div>
          <p className="font-[family-name:var(--font-display)] text-lg font-semibold tracking-tight">
            GoTuk Studio
          </p>
          <p className="text-[11px] text-black/55">
            Signed in as {viewer.name}
            {viewer.email ? ` · ${viewer.email}` : ""} · powered by Lovable
          </p>
          <AppVersion className="mt-1 block" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {previewUrl ? (
            <a
              href={previewUrl}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-medium"
            >
              Open preview
            </a>
          ) : null}
          {projectId ? (
            <span className="hidden rounded-full border border-black/10 bg-white px-3 py-1.5 text-[10px] text-black/55 md:inline">
              {projectId.slice(0, 12)}…
            </span>
          ) : null}
          <Link
            href="/pt"
            className="rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-medium"
          >
            Site estático
          </Link>
          <button
            type="button"
            onClick={async () => {
              await fetch("/api/auth/logout", { method: "POST" });
              router.refresh();
            }}
            className="rounded-full bg-[#1a1a1a] px-3 py-1.5 text-xs font-medium text-white"
          >
            Sign out
          </button>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 overflow-hidden lg:grid-cols-[minmax(300px,380px)_1fr]">
        <section className="min-h-0 border-b border-black/10 lg:border-r lg:border-b-0">
          <ChatPanel
            messages={messages}
            isGenerating={isGenerating || bootstrapping}
            modeLabel={modeLabel}
            error={error}
            onSend={handleSend}
          />
        </section>
        <section className="relative min-h-0 overflow-hidden bg-[#e8e4da]">
          {embedUrl ? (
            <iframe
              title="Lovable preview"
              src={embedUrl}
              className="h-full w-full border-0 bg-white"
              allow="clipboard-read; clipboard-write"
            />
          ) : (
            <div className="grid h-full place-items-center px-6 text-center">
              <div>
                <p className="font-[family-name:var(--font-display)] text-2xl font-semibold text-[#1a1a1a]">
                  {bootstrapping ? "A preparar preview…" : "Sem preview ainda"}
                </p>
                <p className="mt-2 max-w-md text-sm text-black/55">
                  {bootstrapping
                    ? "A criar ou ligar o projeto Lovable desta conta."
                    : "Envia uma mensagem no chat ou configura LOVABLE_API_KEY."}
                </p>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
