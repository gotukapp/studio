export type ProjectFiles = Record<string, string>;

export type ChatRole = "user" | "assistant";

export type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
};

export type GenerateRequest = {
  messages: Array<{ role: ChatRole; content: string }>;
  files: ProjectFiles;
};

export type GenerateResponse = {
  files: ProjectFiles;
  assistantMessage: string;
  mode: "openai" | "mock";
};
