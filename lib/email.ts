import { isPublishedRuntime } from "@/lib/runtime";
import { SITE_URL } from "@/lib/site-url";

type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

export async function sendEmail(input: SendEmailInput): Promise<{
  sent: boolean;
  provider: "resend" | "dev";
}> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from =
    process.env.EMAIL_FROM?.trim() || "GoTuk Studio <onboarding@resend.dev>";

  if (!apiKey) {
    if (isPublishedRuntime()) {
      throw new Error(
        "Email delivery is not configured. Set RESEND_API_KEY before registering Studio accounts."
      );
    }
    // Local only — never return this path from a published runtime.
    console.info(
      `[email:dev] to=${input.to} subject=${input.subject}\n${input.text}`
    );
    return { sent: false, provider: "dev" };
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [input.to],
      subject: input.subject,
      html: input.html,
      text: input.text,
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    console.error(
      `[email:resend] failed status=${response.status} to=${input.to} detail=${detail.slice(0, 300)}`
    );
    throw new Error(`Email send failed: ${detail.slice(0, 200)}`);
  }

  const payload = (await response.json().catch(() => null)) as {
    id?: string;
  } | null;
  console.info(
    `[email:resend] sent id=${payload?.id ?? "unknown"} to=${input.to}`
  );
  return { sent: true, provider: "resend" };
}

function trustedOriginFromHost(hostHeader: string | null): string | null {
  if (!hostHeader) return null;
  const host = hostHeader.split(",")[0]?.trim().toLowerCase() ?? "";
  if (!host || host.includes("/") || host.includes(" ")) return null;

  if (
    host === "web.gotuk.pt" ||
    host === "gotuk.pt" ||
    host === "www.gotuk.pt" ||
    host === "web.gotukapp.workers.dev"
  ) {
    return `https://${host}`;
  }
  if (host.endsWith(".apps.grok.bot")) {
    return `https://${host}`;
  }
  if (
    !isPublishedRuntime() &&
    (host.startsWith("127.0.0.1") || host.startsWith("localhost"))
  ) {
    return `http://${host}`;
  }
  return null;
}

/**
 * Resolve the public origin for verification links.
 * Prefer APP_URL / SITE_URL. Never trust arbitrary Host / X-Forwarded-* alone.
 */
export function appOriginFromRequest(request: Request) {
  const configured = process.env.APP_URL?.trim() || process.env.SITE_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");

  const host =
    request.headers.get("x-forwarded-host") || request.headers.get("host");
  const trusted = trustedOriginFromHost(host);
  if (trusted) return trusted;

  if (isPublishedRuntime()) {
    return SITE_URL;
  }

  return "http://127.0.0.1:3417";
}
