"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { ChatPanel } from "@/components/chat-panel";
import { PreviewPanel } from "@/components/preview-panel";
import { STARTER_FILES } from "@/lib/default-files";
import type { ChatMessage, GenerateResponse, ProjectFiles } from "@/lib/types";

function createId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `msg-${Math.random().toString(36).slice(2, 10)}`;
}

export function ProjectWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [files, setFiles] = useState<ProjectFiles>(STARTER_FILES);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modeLabel, setModeLabel] = useState<string | undefined>();
  const [isGenerating, setIsGenerating] = useState(false);
  const [, startTransition] = useTransition();

  async function generate(
    nextMessages: ChatMessage[],
    currentFiles: ProjectFiles
  ) {
    setIsGenerating(true);
    setError(null);
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.map(({ role, content }) => ({
            role,
            content,
          })),
          files: currentFiles,
        }),
      });

      const data = (await response.json()) as GenerateResponse & {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error || "Generation failed");
      }

      startTransition(() => {
        setFiles(data.files);
        setHasGenerated(true);
        setModeLabel(data.mode === "openai" ? "OpenAI" : "Mock templates");
        setMessages((prev) => [
          ...prev,
          {
            id: createId(),
            role: "assistant",
            content: data.assistantMessage,
          },
        ]);
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setIsGenerating(false);
    }
  }

  function handleSend(prompt: string) {
    const userMessage: ChatMessage = {
      id: createId(),
      role: "user",
      content: prompt,
    };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    void generate(nextMessages, files);
  }

  useEffect(() => {
    const initial = searchParams.get("prompt")?.trim();
    if (!initial) return;

    let cancelled = false;
    const userMessage: ChatMessage = {
      id: createId(),
      role: "user",
      content: initial,
    };

    setMessages([userMessage]);
    setIsGenerating(true);
    setError(null);

    void (async () => {
      try {
        const response = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: [{ role: "user", content: initial }],
            files: STARTER_FILES,
          }),
        });
        const data = (await response.json()) as GenerateResponse & {
          error?: string;
        };
        if (cancelled) return;
        if (!response.ok) {
          throw new Error(data.error || "Generation failed");
        }
        startTransition(() => {
          setFiles(data.files);
          setHasGenerated(true);
          setModeLabel(data.mode === "openai" ? "OpenAI" : "Mock templates");
          setMessages([
            userMessage,
            {
              id: createId(),
              role: "assistant",
              content: data.assistantMessage,
            },
          ]);
        });
        router.replace("/project");
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Something went wrong");
        }
      } finally {
        if (!cancelled) setIsGenerating(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [searchParams, router]);

  return (
    <div className="flex h-dvh min-h-screen flex-col overflow-hidden bg-[linear-gradient(180deg,#f3faf8_0%,#e9efee_100%)]">
      <header className="flex shrink-0 items-center justify-between border-b border-border/70 px-4 py-3 md:px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-xl bg-teal-800 text-sm font-semibold text-teal-50">
            S
          </span>
          <div>
            <p className="font-[family-name:var(--font-display)] text-lg leading-none tracking-tight">
              Spark
            </p>
            <p className="text-[11px] text-muted-foreground">AI app builder</p>
          </div>
        </Link>
        <Link
          href="/"
          className="text-sm text-teal-900/70 transition hover:text-teal-950"
        >
          New project
        </Link>
      </header>

      <div className="grid min-h-0 flex-1 overflow-hidden lg:grid-cols-[minmax(300px,380px)_1fr]">
        <section className="flex min-h-0 flex-col overflow-hidden border-b border-border/70 lg:border-r lg:border-b-0">
          <ChatPanel
            messages={messages}
            isGenerating={isGenerating}
            modeLabel={modeLabel}
            error={error}
            onSend={handleSend}
          />
        </section>
        <section className="flex min-h-0 flex-col overflow-hidden">
          <PreviewPanel
            files={files}
            isGenerating={isGenerating}
            hasGenerated={hasGenerated}
          />
        </section>
      </div>
    </div>
  );
}
