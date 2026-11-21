export function StudioSetupNotice({ message }: { message: string }) {
  return (
    <div className="grid min-h-screen place-items-center bg-[#f3f1ea] px-6">
      <div className="w-full max-w-lg rounded-[1.75rem] border border-black/10 bg-white p-7 shadow-[0_24px_80px_rgba(0,0,0,0.06)]">
        <p className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-[#1a1a1a]">
          Studio needs a database
        </p>
        <p className="mt-3 text-sm leading-relaxed text-[#4b5563]">{message}</p>
        <ol className="mt-5 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-[#4b5563]">
          <li>Create a Postgres database (Neon, Supabase, etc.).</li>
          <li>
            On Cloudflare, add a Hyperdrive config or set the{" "}
            <code className="rounded bg-[#f3f1ea] px-1">DATABASE_URL</code>{" "}
            Worker secret.
          </li>
          <li>
            Run{" "}
            <code className="rounded bg-[#f3f1ea] px-1">
              npm run migrate
            </code>{" "}
            with that URL, then redeploy.
          </li>
        </ol>
      </div>
    </div>
  );
}
