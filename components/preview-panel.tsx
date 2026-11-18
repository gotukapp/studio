"use client";

import {
  SandpackCodeEditor,
  SandpackLayout,
  SandpackPreview,
  SandpackProvider,
  useSandpack,
} from "@codesandbox/sandpack-react";
import { useEffect, useMemo } from "react";
import { FILE_ORDER } from "@/lib/default-files";
import type { ProjectFiles } from "@/lib/types";
import { cn } from "@/lib/utils";

type PreviewPanelProps = {
  files: ProjectFiles;
  isGenerating: boolean;
  hasGenerated: boolean;
};

function FileTabs({ fileNames }: { fileNames: string[] }) {
  const { sandpack } = useSandpack();
  const activeFile = sandpack.activeFile;

  return (
    <div className="flex flex-wrap gap-1.5">
      {fileNames.map((name) => (
        <button
          key={name}
          type="button"
          onClick={() => sandpack.setActiveFile(name)}
          className={cn(
            "rounded-md px-2 py-1 font-mono text-[11px] transition-colors",
            activeFile === name
              ? "bg-teal-800 text-teal-50"
              : "bg-white/70 text-muted-foreground hover:bg-white"
          )}
        >
          {name.replace(/^\//, "")}
        </button>
      ))}
    </div>
  );
}

function SyncActiveFile({ file }: { file: string }) {
  const { sandpack } = useSandpack();
  useEffect(() => {
    if (file && sandpack.activeFile !== file) {
      sandpack.setActiveFile(file);
    }
  }, [file, sandpack]);
  return null;
}

export function PreviewPanel({
  files,
  isGenerating,
  hasGenerated,
}: PreviewPanelProps) {
  const fileNames = useMemo(() => {
    const keys = Object.keys(files);
    const ordered = FILE_ORDER.filter((name) => keys.includes(name));
    const rest = keys.filter(
      (name) => !ordered.includes(name as (typeof FILE_ORDER)[number])
    );
    return [...ordered, ...rest];
  }, [files]);

  const sandpackFiles = useMemo(() => {
    const next: Record<string, string> = {};
    for (const [path, code] of Object.entries(files)) {
      next[path] = code;
    }
    return next;
  }, [files]);

  const activeFile = fileNames[0] ?? "/App.js";

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between border-b border-border/70 px-4 py-3">
        <div>
          <p className="text-sm font-medium tracking-tight">Live preview</p>
          <p className="text-xs text-muted-foreground">
            Sandpack React runtime · edit files below
          </p>
        </div>
      </div>

      <div
        className={cn(
          "relative min-h-0 flex-1 bg-[#f4f8f7] transition-opacity duration-500",
          isGenerating ? "opacity-60" : "opacity-100",
          hasGenerated ? "animate-in fade-in duration-500" : ""
        )}
      >
        {!hasGenerated ? (
          <div className="flex h-full min-h-[320px] items-center justify-center bg-[radial-gradient(circle_at_top,#d9f3ec,transparent_55%),linear-gradient(180deg,#f7fbfa,#eef3f2)] p-6 text-center">
            <div className="max-w-sm">
              <p className="font-[family-name:var(--font-display)] text-2xl tracking-tight text-teal-950">
                {isGenerating
                  ? "Building your preview…"
                  : "Waiting for your first build"}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {isGenerating
                  ? "Hang tight — Spark is generating a React app from your prompt."
                  : "Send a prompt in chat to generate a React app you can preview and refine instantly."}
              </p>
            </div>
          </div>
        ) : (
          <SandpackProvider
            key={Object.values(sandpackFiles).join("\n---\n")}
            template="react"
            theme="light"
            files={sandpackFiles}
            options={{
              activeFile,
              classes: {
                "sp-wrapper": "h-full",
                "sp-layout": "h-full border-0 rounded-none",
                "sp-stack": "h-full",
              },
            }}
          >
            <div className="flex items-center justify-end border-b border-border/60 px-4 py-2">
              <FileTabs fileNames={fileNames} />
            </div>
            <SyncActiveFile file={activeFile} />
            <SandpackLayout>
              <SandpackPreview
                showOpenInCodeSandbox={false}
                showRefreshButton
                style={{ height: "58%", minHeight: 280 }}
              />
              <SandpackCodeEditor
                showLineNumbers
                showTabs={false}
                style={{ height: "42%", minHeight: 180 }}
              />
            </SandpackLayout>
          </SandpackProvider>
        )}
      </div>
    </div>
  );
}
