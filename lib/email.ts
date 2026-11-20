import { isPublishedRuntime } from "@/lib/runtime";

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

export function appOriginFromRequest(request: Request) {
  const configured = process.env.APP_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");

  const host =
    request.headers.get("x-forwarded-host") || request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") || "http";
  if (host) return `${proto}://${host}`;

  return "http://127.0.0.1:3417";
}
