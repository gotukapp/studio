"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { sanitizeSiteContent } from "@/lib/safe-urls";
import { CONTENT_STORAGE_KEY } from "@/lib/site-types";
import type { SiteContent } from "@/lib/site-types";

type ContentContextValue = {
  content: SiteContent;
  setContent: (next: SiteContent) => void;
  resetContent: () => void;
  hasOverride: boolean;
};

const ContentContext = createContext<ContentContextValue | null>(null);

export function ContentProvider({
  initial,
  children,
}: {
  initial: SiteContent;
  children: ReactNode;
}) {
  const [content, setContentState] = useState<SiteContent>(initial);
  const [hasOverride, setHasOverride] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CONTENT_STORAGE_KEY);
      if (!raw) return;
      const parsed = sanitizeSiteContent(JSON.parse(raw) as SiteContent);
      setContentState(parsed);
      setHasOverride(true);
    } catch {
      // ignore corrupt storage
    }
  }, []);

  const value = useMemo<ContentContextValue>(
    () => ({
      content,
      hasOverride,
      setContent: (next) => {
        setContentState(next);
        setHasOverride(true);
        localStorage.setItem(CONTENT_STORAGE_KEY, JSON.stringify(next));
      },
      resetContent: () => {
        localStorage.removeItem(CONTENT_STORAGE_KEY);
        setContentState(initial);
        setHasOverride(false);
      },
    }),
    [content, hasOverride, initial]
  );

  return (
    <ContentContext.Provider value={value}>{children}</ContentContext.Provider>
  );
}

export function useSiteContent() {
  const ctx = useContext(ContentContext);
  if (!ctx) {
    throw new Error("useSiteContent must be used within ContentProvider");
  }
  return ctx;
}
