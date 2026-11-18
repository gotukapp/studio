"use client";

import { ArrowRight, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const SUGGESTIONS = [
  "Build a todo app with a calm teal look",
  "Create a weather widget for three cities",
  "Make a portfolio page for a product designer",
  "Build a compact calculator",
];

export function LandingPrompt() {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");

  function start(value: string) {
    const next = value.trim();
    if (!next) return;
    router.push(`/project?prompt=${encodeURIComponent(next)}`);
  }

  return (
    <div className="mx-auto w-full max-w-2xl animate-in fade-in slide-in-from-bottom-2 duration-700">
      <div className="rounded-3xl border border-white/50 bg-white/70 p-3 shadow-[0_24px_80px_rgba(15,84,74,0.12)] backdrop-blur-md">
        <Textarea
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="Describe an app — a habit tracker, a menu site, a quiz…"
          className="min-h-28 resize-none border-0 bg-transparent px-3 py-3 text-base shadow-none focus-visible:ring-0 md:text-[1.05rem]"
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              start(prompt);
            }
          }}
        />
        <div className="flex items-center justify-between gap-3 px-2 pb-1">
          <p className="hidden text-xs text-muted-foreground sm:block">
            Spark generates a live React preview you can iterate on in chat.
          </p>
          <Button
            type="button"
            size="lg"
            className="ml-auto bg-teal-800 text-teal-50 hover:bg-teal-800/90"
            onClick={() => start(prompt)}
            disabled={!prompt.trim()}
          >
            Generate
            <ArrowRight className="size-4" />
          </Button>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {SUGGESTIONS.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => start(suggestion)}
            className="inline-flex items-center gap-1.5 rounded-full border border-teal-900/10 bg-white/55 px-3 py-1.5 text-xs text-teal-950/80 transition hover:bg-white"
          >
            <Sparkles className="size-3 text-teal-700" />
            {suggestion}
          </button>
        ))}
      </div>
    </div>
  );
}
