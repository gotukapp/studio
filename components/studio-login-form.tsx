"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AppVersion } from "@/components/app-version";
import { Button } from "@/components/ui/button";
import {
  ALLOWED_EMAIL_DOMAINS,
  allowedEmailDomainsLabel,
} from "@/lib/auth-shared";

type Mode = "login" | "register" | "forgot";

export function StudioLoginForm() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [devLink, setDevLink] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);
    setDevLink(null);
    try {
      const endpoint =
        mode === "login"
          ? "/api/auth/login"
          : mode === "register"
            ? "/api/auth/register"
            : "/api/auth/forgot-password";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "login"
            ? { email, password }
            : mode === "register"
              ? { email, password, name }
              : { email }
        ),
      });
      const data = (await response.json()) as {
        error?: string;
        message?: string;
        verificationUrl?: string;
        resetUrl?: string;
      };
      if (!response.ok) {
        throw new Error(data.error || "Authentication failed");
      }
      if (mode === "register") {
        setNotice(
          data.message ||
            "Check your email for a confirmation link before signing in."
        );
        setDevLink(data.verificationUrl || null);
        setMode("login");
        return;
      }
      if (mode === "forgot") {
        setNotice(
          data.message ||
            "If that email has a Studio account, we sent a password reset link."
        );
        setDevLink(data.resetUrl || null);
        return;
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-[#f3f1ea] px-6">
      <div className="w-full max-w-md rounded-[1.75rem] border border-black/10 bg-white p-7 shadow-[0_24px_80px_rgba(0,0,0,0.06)]">
        <p className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-[#1a1a1a]">
          GoTuk Studio
        </p>
        <p className="mt-2 text-sm leading-relaxed text-[#4b5563]">
          {mode === "forgot"
            ? "Enter your work email and we’ll send a reset link."
            : `Sign in with a work email ending in ${allowedEmailDomainsLabel()}. New accounts must confirm the email we send.`}
        </p>

        {mode !== "forgot" ? (
          <div className="mt-5 flex gap-2 rounded-full bg-[#f3f1ea] p-1">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={`flex-1 rounded-full px-3 py-2 text-sm font-medium ${
                mode === "login" ? "bg-white shadow-sm" : "text-[#6b7280]"
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => setMode("register")}
              className={`flex-1 rounded-full px-3 py-2 text-sm font-medium ${
                mode === "register" ? "bg-white shadow-sm" : "text-[#6b7280]"
              }`}
            >
              Create account
            </button>
          </div>
        ) : null}

        <form onSubmit={submit} className="mt-5 space-y-3">
          {mode === "register" ? (
            <label className="block text-sm">
              <span className="mb-1.5 block text-[#4b5563]">Name</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-black/10 px-3 py-2.5 outline-none focus:border-[#F5C518]"
                placeholder="Ana Silva"
                autoComplete="name"
              />
            </label>
          ) : null}
          <label className="block text-sm">
            <span className="mb-1.5 block text-[#4b5563]">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-black/10 px-3 py-2.5 outline-none focus:border-[#F5C518]"
              placeholder={`you@${ALLOWED_EMAIL_DOMAINS[0]}`}
              autoComplete="email"
            />
          </label>
          {mode !== "forgot" ? (
            <label className="block text-sm">
              <span className="mb-1.5 block text-[#4b5563]">Password</span>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-black/10 px-3 py-2.5 outline-none focus:border-[#F5C518]"
                placeholder="At least 8 characters"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
              />
            </label>
          ) : null}
          {notice ? (
            <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
              {notice}
            </p>
          ) : null}
          {devLink ? (
            <p className="break-all rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900">
              Local only — link:{" "}
              <a className="underline" href={devLink}>
                {devLink}
              </a>
            </p>
          ) : null}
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
            {loading
              ? "Please wait…"
              : mode === "login"
                ? "Sign in"
                : mode === "register"
                  ? "Create account"
                  : "Send reset link"}
          </Button>
        </form>

        {mode === "login" ? (
          <button
            type="button"
            onClick={() => {
              setMode("forgot");
              setError(null);
              setNotice(null);
              setDevLink(null);
            }}
            className="mt-4 w-full text-center text-sm text-[#6b7280] hover:text-[#1a1a1a]"
          >
            Forgot password?
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
              setNotice(null);
              setDevLink(null);
            }}
            className="mt-4 w-full text-center text-sm text-[#6b7280] hover:text-[#1a1a1a]"
          >
            Back to sign in
          </button>
        )}

        <Link
          href="/pt"
          className="mt-3 block text-center text-sm text-[#6b7280] hover:text-[#1a1a1a]"
        >
          Back to public site
        </Link>
        <AppVersion className="mt-4 block text-center" />
      </div>
    </div>
  );
}
