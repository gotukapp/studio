"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { AppVersion } from "@/components/app-version";
import { ChatPanel } from "@/components/chat-panel";
import { ContentProvider, useSiteContent } from "@/components/site/content-provider";
import { HomePage } from "@/components/site/home-page";
import { getDefaultContent } from "@/lib/site-content";
import type { SiteContent } from "@/lib/site-types";
import type { ChatAttachment, ChatMessage } from "@/lib/types";

function createId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `msg-${Math.random().toString(36).slice(2, 10)}`;
}

function StudioInner({
  viewer,
}: {
  viewer: { name: string; email: string };
}) {
  const router = useRouter();
  const { content, setContent, resetContent, hasOverride } = useSiteContent();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: createId(),
      role: "assistant",
      content:
        "Este é o Studio GoTuk. Com STUDIO_AGENT_URL ativo, as alterações correm num ambiente Grok completo (Cloud Agent no repositório). Sem isso, uso o editor local / GitHub Contents.",
    },
  ]);
  const [error, setError] = useState<string | null>(null);
  const [modeLabel, setModeLabel] = useState<string | undefined>();
  const [isGenerating, setIsGenerating] = useState(false);
  const [, startTransition] = useTransition();
  const [previewLocale, setPreviewLocale] = useState<"pt" | "en">("pt");
  const [lastCommitUrl, setLastCommitUrl] = useState<string | null>(null);
  const [repoLabel, setRepoLabel] = useState<string | null>(null);

  const previewKey = useMemo(
    () => content.home[previewLocale].heroTitle,
    [content, previewLocale]
  );

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch("/api/studio/repo");
        const data = (await response.json()) as {
          configured?: boolean;
          repo?: string;
          editBranch?: string;
        };
        if (cancelled || !response.ok) return;
        if (data.configured && data.repo) {
          setRepoLabel(
            data.editBranch ? `${data.repo}@${data.editBranch}` : data.repo
          );
        }
      } catch {
        /* optional status */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function generate(nextMessages: ChatMessage[], current: SiteContent) {
    setIsGenerating(true);
    setError(null);
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.map(
            ({ role, content: text, attachments }) => ({
              role,
              content: text,
              attachments:
                role === "user" && attachments?.length
                  ? attachments.map(({ url, contentType, name }) => ({
                      url,
                      contentType,
                      name,
                    }))
                  : undefined,
            })
          ),
          content: current,
        }),
      });
      const data = (await response.json()) as {
        content?: SiteContent;
        assistantMessage?: string;
        mode?: "openai" | "mock" | "github" | "agent";
        error?: string;
        gitError?: string;
        git?: { htmlUrl?: string; commitSha?: string; branch?: string };
      };
      if (!response.ok) throw new Error(data.error || "Generation failed");
      if (!data.content && data.mode !== "agent") {
        throw new Error("No content returned");
      }

      startTransition(() => {
        if (data.content) setContent(data.content as SiteContent);
        setModeLabel(
          data.mode === "agent"
            ? "Grok env"
            : data.mode === "github"
              ? "GitHub"
              : data.mode === "openai"
                ? "OpenAI"
                : "Mock editor"
        );
        if (data.git?.htmlUrl) setLastCommitUrl(data.git.htmlUrl);
        setMessages((prev) => [
          ...prev,
          {
            id: createId(),
            role: "assistant",
            content: data.assistantMessage || "Conteúdo atualizado.",
          },
        ]);
      });
      if (data.gitError) {
        setError(`AI ok, but git push failed: ${data.gitError}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setIsGenerating(false);
    }
  }

  function handleSend(prompt: string, attachments: ChatAttachment[] = []) {
    const userMessage: ChatMessage = {
      id: createId(),
      role: "user",
      content: prompt,
      attachments: attachments.length ? attachments : undefined,
    };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    void generate(nextMessages, content);
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(content, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "gotuk-site.json";
    anchor.click();
    URL.revokeObjectURL(url);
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
            {viewer.email ? ` · ${viewer.email}` : ""}
            {repoLabel ? ` · ${repoLabel}` : " · local preview"}
          </p>
          <AppVersion className="mt-1 block" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewLocale((v) => (v === "pt" ? "en" : "pt"))}
            className="rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-medium"
          >
            Preview {previewLocale.toUpperCase()}
          </button>
          {lastCommitUrl ? (
            <a
              href={lastCommitUrl}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-medium"
            >
              Last commit
            </a>
          ) : null}
          <button
            type="button"
            onClick={exportJson}
            className="rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-medium"
          >
            Export JSON
          </button>
          {hasOverride ? (
            <button
              type="button"
              onClick={resetContent}
              className="rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-medium"
            >
              Reset
            </button>
          ) : null}
          <Link
            href="/pt"
            className="rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-medium"
          >
            Ver site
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
            isGenerating={isGenerating}
            modeLabel={modeLabel}
            error={error}
            onSend={handleSend}
          />
        </section>
        <section className="min-h-0 overflow-auto bg-white" key={previewKey}>
          <div className="pointer-events-none origin-top scale-[0.92] md:scale-100">
            <HomePage locale={previewLocale} />
          </div>
        </section>
      </div>
    </div>
  );
}

export function StudioWorkspace({
  viewer,
}: {
  viewer: { name: string; email: string };
}) {
  return (
    <ContentProvider initial={getDefaultContent()}>
      <StudioInner viewer={viewer} />
    </ContentProvider>
  );
}
