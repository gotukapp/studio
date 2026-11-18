import { Suspense } from "react";
import { ProjectWorkspace } from "@/components/project-workspace";

export default function ProjectPage() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-screen place-items-center bg-[#f3faf8] text-sm text-teal-900/70">
          Opening Spark workspace…
        </div>
      }
    >
      <ProjectWorkspace />
    </Suspense>
  );
}
