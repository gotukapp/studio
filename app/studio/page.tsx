import type { Metadata } from "next";
import { Suspense } from "react";
import { StudioWorkspace } from "@/components/studio-workspace";

export const metadata: Metadata = {
  title: "Studio",
  robots: { index: false, follow: false },
};

export default function StudioPage() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-screen place-items-center text-sm text-black/60">
          A abrir o Studio…
        </div>
      }
    >
      <StudioWorkspace />
    </Suspense>
  );
}
