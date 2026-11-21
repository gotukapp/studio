export function StudioSetupNotice({ message }: { message: string }) {
  return (
    <div className="grid min-h-screen place-items-center bg-[#f3f1ea] px-6">
      <div className="w-full max-w-lg rounded-[1.75rem] border border-black/10 bg-white p-7 shadow-[0_24px_80px_rgba(0,0,0,0.06)]">
        <p className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-[#1a1a1a]">
          Studio needs D1
        </p>
        <p className="mt-3 text-sm leading-relaxed text-[#4b5563]">{message}</p>
        <ol className="mt-5 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-[#4b5563]">
          <li>
            Create the database:{" "}
            <code className="rounded bg-[#f3f1ea] px-1">
              npx wrangler d1 create gotuk
            </code>
          </li>
          <li>
            Paste the{" "}
            <code className="rounded bg-[#f3f1ea] px-1">database_id</code> into{" "}
            <code className="rounded bg-[#f3f1ea] px-1">wrangler.jsonc</code>
          </li>
          <li>
            Apply migrations:{" "}
            <code className="rounded bg-[#f3f1ea] px-1">
              npm run migrate:remote
            </code>
          </li>
          <li>
            Redeploy:{" "}
            <code className="rounded bg-[#f3f1ea] px-1">
              npm run deploy:cf
            </code>{" "}
            (preview at web.gotukapp.workers.dev)
          </li>
        </ol>
      </div>
    </div>
  );
}
