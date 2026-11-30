"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AppVersion } from "@/components/app-version";
import { Button } from "@/components/ui/button";

export function StudioResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error || "Could not reset password");
      }
      router.replace("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reset password");
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f3f1ea] px-6">
        <div className="w-full max-w-md rounded-[1.75rem] border border-black/10 bg-white p-7">
          <p className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight">
            Reset link missing
          </p>
          <p className="mt-2 text-sm text-[#4b5563]">
            Request a new password reset from the Studio sign-in page.
          </p>
          <Link
            href="/admin"
            className="mt-5 block text-center text-sm text-[#6b7280] hover:text-[#1a1a1a]"
          >
            Back to sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid min-h-screen place-items-center bg-[#f3f1ea] px-6">
      <div className="w-full max-w-md rounded-[1.75rem] border border-black/10 bg-white p-7 shadow-[0_24px_80px_rgba(0,0,0,0.06)]">
        <p className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-[#1a1a1a]">
          Choose a new password
        </p>
        <p className="mt-2 text-sm leading-relaxed text-[#4b5563]">
          Enter a new password for your GoTuk Studio account.
        </p>

        <form onSubmit={submit} className="mt-5 space-y-3">
          <label className="block text-sm">
            <span className="mb-1.5 block text-[#4b5563]">New password</span>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-black/10 px-3 py-2.5 outline-none focus:border-[#F5C518]"
              placeholder="At least 8 characters"
              autoComplete="new-password"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1.5 block text-[#4b5563]">Confirm password</span>
            <input
              type="password"
              required
              minLength={8}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="w-full rounded-xl border border-black/10 px-3 py-2.5 outline-none focus:border-[#F5C518]"
              placeholder="Repeat password"
              autoComplete="new-password"
            />
          </label>
          {error ? (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          ) : null}
          <Button
            type="submit"
            disabled={loading}
            className="h-11 w-full rounded-full bg-[#1a1a1a] text-white hover:bg-[#1a1a1a]/90"
          >
            {loading ? "Please wait…" : "Update password"}
          </Button>
        </form>

        <Link
          href="/admin"
          className="mt-5 block text-center text-sm text-[#6b7280] hover:text-[#1a1a1a]"
        >
          Back to sign in
        </Link>
        <AppVersion className="mt-4 block text-center" />
      </div>
    </div>
  );
}
