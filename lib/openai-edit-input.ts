import type { SiteContent } from "@/lib/site-types";

type ChatRole = "user" | "assistant";

type Attachment = {
  url: string;
  contentType?: string;
  name?: string;
};

/**
 * Responses API `text.format: json_object` requires the word "json" in an
 * input *message* (not only in `instructions`). Use a user message item.
 * Image attachments are passed as input_image when the URL is usable.
 */
export function buildResponsesEditInput(
  messages: Array<{
    role: ChatRole;
    content: string;
    attachments?: Attachment[];
  }>,
  current: SiteContent
) {
  const latestUser = [...messages].reverse().find((m) => m.role === "user");
  const latest = latestUser?.content ?? "";
  const attachments = latestUser?.attachments ?? [];

  const contentParts: Array<
    | { type: "input_text"; text: string }
    | { type: "input_image"; image_url: string; detail: "auto" }
  > = [
    {
      type: "input_text",
      text: [
        "Respond with a json object that has assistantMessage and content.",
        "Apply this website edit request:",
        JSON.stringify({
          request: latest,
          attachments: attachments.map((item) => ({
            url: item.url,
            contentType: item.contentType,
            name: item.name,
          })),
          history: messages.slice(-8).map(({ role, content, attachments: files }) => ({
            role,
            content,
            attachments: files?.map((file) => file.url),
          })),
          currentContent: current,
          imageSlots: [
            "images.homeHero",
            "images.homeSection",
            "images.aboutHero",
            "images.gotukersHero",
            "images.gotukersFeature",
            "images.guidesHero",
          ],
        }),
      ].join("\n"),
    },
  ];

  for (const file of attachments.slice(0, 4)) {
    // Absolute URL preferred for vision; relative /api/media may not fetch from the model host.
    // Still include the path in JSON above so the model can assign it to images.*.
    if (/^https?:\/\//i.test(file.url)) {
      contentParts.push({
        type: "input_image",
        image_url: file.url,
        detail: "auto",
      });
    }
  }

  return [
    {
      role: "user" as const,
      content: contentParts,
    },
  ];
}
