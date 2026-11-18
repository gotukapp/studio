"use client";

import { Loader2, SendHorizontal, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import type { ChatMessage } from "@/lib/types";
import { cn } from "@/lib/utils";

type ChatPanelProps = {
  messages: ChatMessage[];
  isGenerating: boolean;
  modeLabel?: string;
  error?: string | null;
  onSend: (prompt: string) => void;
};

export function ChatPanel({
  messages,
  isGenerating,
  modeLabel,
  error,
  onSend,
}: ChatPanelProps) {
  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isGenerating]);

  function submit() {
    const value = draft.trim();
    if (!value || isGenerating) return;
    setDraft("");
    onSend(value);
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between border-b border-border/70 px-4 py-3">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-teal-700" />
          <div>
            <p className="text-sm font-medium tracking-tight">Spark chat</p>
            <p className="text-xs text-muted-foreground">
              Describe changes — preview updates live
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
              Ask for a todo app, weather widget, portfolio, calculator — or
              anything else. Without an API key, Spark uses built-in templates.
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
            </div>
          ))}
          {isGenerating ? (
            <div className="mr-auto flex items-center gap-2 rounded-2xl border border-border/70 bg-white/80 px-3.5 py-2.5 text-sm text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" />
              Building preview…
            </div>
          ) : null}
          {error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          ) : null}
          <div ref={endRef} />
        </div>
      </ScrollArea>

      <div className="border-t border-border/70 p-3">
        <div className="rounded-2xl border border-border bg-white/80 p-2 shadow-sm">
          <Textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Make the header darker and add a signup button…"
            className="min-h-16 border-0 bg-transparent px-2 shadow-none focus-visible:ring-0"
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                submit();
              }
            }}
          />
          <div className="flex items-center justify-between px-1 pb-1">
            <p className="text-[11px] text-muted-foreground">
              Enter to send · Shift+Enter for newline
            </p>
            <Button
              type="button"
              size="sm"
              onClick={submit}
              disabled={isGenerating || !draft.trim()}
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
