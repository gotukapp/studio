"use client";

import { Loader2, Paperclip, SendHorizontal, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import type { ChatAttachment, ChatMessage } from "@/lib/types";
import { cn } from "@/lib/utils";

type ChatPanelProps = {
  messages: ChatMessage[];
  isGenerating: boolean;
  modeLabel?: string;
  error?: string | null;
  onSend: (prompt: string, attachments: ChatAttachment[]) => void;
};

export function ChatPanel({
  messages,
  isGenerating,
  modeLabel,
  error,
  onSend,
}: ChatPanelProps) {
  const [draft, setDraft] = useState("");
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isGenerating]);

  async function addFiles(fileList: FileList | null) {
    if (!fileList?.length || isGenerating) return;
    setUploadError(null);
    setUploading(true);
    try {
      const next: ChatAttachment[] = [];
      for (const file of Array.from(fileList).slice(0, 4)) {
        const body = new FormData();
        body.set("file", file);
        const response = await fetch("/api/media", {
          method: "POST",
          body,
        });
        const data = (await response.json()) as {
          url?: string;
          contentType?: string;
          name?: string;
          error?: string;
        };
        if (!response.ok || !data.url) {
          throw new Error(data.error || `Upload failed for ${file.name}`);
        }
        next.push({
          url: data.url,
          contentType: data.contentType || file.type,
          name: data.name || file.name,
        });
      }
      setAttachments((prev) => [...prev, ...next].slice(0, 4));
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function submit() {
    const value = draft.trim();
    if ((!value && attachments.length === 0) || isGenerating || uploading) {
      return;
    }
    const prompt =
      value ||
      "Usa a(s) imagem(ns) anexada(s) no site — escolhe o slot certo (homeHero, homeSection, aboutHero, gotukersHero, gotukersFeature, guidesHero).";
    setDraft("");
    const pending = attachments;
    setAttachments([]);
    onSend(prompt, pending);
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between border-b border-border/70 px-4 py-3">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-teal-700" />
          <div>
            <p className="text-sm font-medium tracking-tight">Editor chat</p>
            <p className="text-xs text-muted-foreground">
              Pede mudanças — o site atualiza ao vivo
            </p>
          </div>
        </div>
        {modeLabel ? (
          <span className="rounded-md border border-teal-700/15 bg-teal-700/8 px-2 py-1 text-[11px] font-medium text-teal-800">
            {modeLabel}
          </span>
        ) : null}
      </div>

      <ScrollArea className="min-h-0 flex-1 px-4">
        <div className="flex flex-col gap-3 py-4">
          {messages.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border/80 bg-white/50 px-4 py-6 text-sm text-muted-foreground animate-in fade-in duration-500">
              Exemplos: “encurta o hero”, “melhora o SEO”, anexa uma foto e diz
              “usa no hero”. Sem API key usa edições mock.
            </div>
          ) : null}
          {messages.map((message) => (
            <div
              key={message.id}
              className={cn(
                "max-w-[92%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed animate-in fade-in slide-in-from-bottom-1 duration-300",
                message.role === "user"
                  ? "ml-auto bg-teal-800 text-teal-50"
                  : "mr-auto border border-border/70 bg-white/80 text-foreground"
              )}
            >
              {message.content}
              {message.attachments?.length ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {message.attachments.map((file) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={file.url}
                      src={file.url}
                      alt={file.name || "attachment"}
                      className="h-16 w-16 rounded-lg object-cover ring-1 ring-black/10"
                    />
                  ))}
                </div>
              ) : null}
            </div>
          ))}
          {isGenerating ? (
            <div className="mr-auto flex items-center gap-2 rounded-2xl border border-border/70 bg-white/80 px-3.5 py-2.5 text-sm text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" />
              A atualizar o site…
            </div>
          ) : null}
          {error || uploadError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error || uploadError}
            </div>
          ) : null}
          <div ref={endRef} />
        </div>
      </ScrollArea>

      <div className="border-t border-border/70 p-3">
        <div className="rounded-2xl border border-border bg-white/80 p-2 shadow-sm">
          {attachments.length ? (
            <div className="mb-2 flex flex-wrap gap-2 px-2 pt-1">
              {attachments.map((file) => (
                <div key={file.url} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={file.url}
                    alt={file.name || "attachment"}
                    className="h-14 w-14 rounded-lg object-cover ring-1 ring-black/10"
                  />
                  <button
                    type="button"
                    aria-label="Remove attachment"
                    className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-black text-white"
                    onClick={() =>
                      setAttachments((prev) =>
                        prev.filter((item) => item.url !== file.url)
                      )
                    }
                  >
                    <X className="size-3" />
                  </button>
                </div>
              ))}
            </div>
          ) : null}
          <Textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Torna o hero mais curto… ou anexa uma imagem"
            className="min-h-16 border-0 bg-transparent px-2 shadow-none focus-visible:ring-0"
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                submit();
              }
            }}
            onPaste={(event) => {
              const files = event.clipboardData?.files;
              if (files?.length) {
                event.preventDefault();
                void addFiles(files);
              }
            }}
          />
          <div className="flex items-center justify-between px-1 pb-1">
            <div className="flex items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                className="hidden"
                onChange={(event) => void addFiles(event.target.files)}
              />
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={isGenerating || uploading || attachments.length >= 4}
                onClick={() => fileRef.current?.click()}
                className="text-muted-foreground"
              >
                {uploading ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Paperclip className="size-3.5" />
                )}
                Attach
              </Button>
              <p className="text-[11px] text-muted-foreground">
                Enter to send · images up to 4MB
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={submit}
              disabled={
                isGenerating ||
                uploading ||
                (!draft.trim() && attachments.length === 0)
              }
              className="bg-teal-800 text-teal-50 hover:bg-teal-800/90"
            >
              {isGenerating ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <SendHorizontal className="size-3.5" />
              )}
              Send
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
