import type { SiteContent } from "@/lib/site-types";

type ChatRole = "user" | "assistant";

/**
 * Responses API `text.format: json_object` validates the word "json" against
 * `input` messages only — `instructions` alone is not enough.
 */
export function buildResponsesEditInput(
  messages: Array<{ role: ChatRole; content: string }>,
  current: SiteContent
) {
  const latest =
    [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
  return [
    "Apply the website edit request and return a json object with",
    "assistantMessage and the full updated content.",
    "",
    JSON.stringify({
      request: latest,
      history: messages.slice(-8),
      currentContent: current,
    }),
  ].join("\n");
}
