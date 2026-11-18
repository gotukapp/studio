import type { Metadata } from "next";
import { Suspense } from "react";
import { StudioLoginForm } from "@/components/studio-login-form";
import { StudioWorkspace } from "@/components/studio-workspace";
import { readSessionUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Studio",
  robots: { index: false, follow: false },
};

export default async function StudioPage() {
  const user = await readSessionUser();

  if (!user) {
    return <StudioLoginForm />;
  }

  return (
    <Suspense
      fallback={
        <div className="grid min-h-screen place-items-center text-sm text-black/60">
          A abrir o Studio…
        </div>
      }
    >
      <StudioWorkspace
        viewer={{
          name: user.name || "GoTuk editor",
          email: user.email,
        }}
      />
    </Suspense>
  );
}
