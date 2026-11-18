import Link from "next/link";

export function StudioSignedOut({ reason }: { reason?: string }) {
  return (
    <div className="grid min-h-screen place-items-center bg-[#f3f1ea] px-6">
      <div className="max-w-md text-center">
        <p className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-[#1a1a1a]">
          Studio locked
        </p>
        <p className="mt-3 text-sm leading-relaxed text-[#4b5563]">
          Sign in with Cursor to edit the GoTuk site. Publish the app as{" "}
          <strong>private</strong> or <strong>team</strong> so only invited
          people can open Studio.
        </p>
        {reason ? (
          <p className="mt-3 text-xs text-[#9ca3af]">Reason: {reason}</p>
        ) : null}
        <Link
          href="/pt"
          className="mt-8 inline-flex rounded-full bg-[#1a1a1a] px-5 py-2.5 text-sm font-medium text-white"
        >
          Back to site
        </Link>
      </div>
    </div>
  );
}
