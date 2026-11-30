export type ChatRole = "user" | "assistant";

export type ChatAttachment = {
  url: string;
  contentType: string;
  name?: string;
};

export type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  attachments?: ChatAttachment[];
};
