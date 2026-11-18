import type { Metadata } from "next";
import { headers } from "next/headers";
import { Suspense } from "react";
import { StudioSignedOut } from "@/components/studio-auth-gate";
import { StudioWorkspace } from "@/components/studio-workspace";
import { getIdentity } from "../../cursor/identity";

export const metadata: Metadata = {
  title: "Studio",
  robots: { index: false, follow: false },
};

export default async function StudioPage() {
  const identity = await getIdentity(await headers());

  if (!identity.verified || identity.kind !== "person") {
    return (
      <StudioSignedOut
        reason={identity.verified ? "key_not_allowed" : identity.reason}
      />
    );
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
          name: identity.name || "GoTuk editor",
          email: identity.email,
        }}
      />
    </Suspense>
  );
}
