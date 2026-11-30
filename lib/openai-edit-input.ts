import type { SiteContent } from "@/lib/site-types";

type ChatRole = "user" | "assistant";

/**
 * Responses API `text.format: json_object` requires the word "json" in an
 * input *message* (not only in `instructions`). Use a user message item.
 */
export function buildResponsesEditInput(
  messages: Array<{ role: ChatRole; content: string }>,
  current: SiteContent
) {
  const latest =
    [...messages].reverse().find((m) => m.role === "user")?.content ?? "";

  return [
    {
      role: "user" as const,
      content: [
        {
          type: "input_text" as const,
          text: [
            "Respond with a json object that has assistantMessage and content.",
            "Apply this website edit request:",
            JSON.stringify({
              request: latest,
              history: messages.slice(-8),
              currentContent: current,
            }),
          ].join("\n"),
        },
      ],
    },
  ];
}
