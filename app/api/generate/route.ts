import OpenAI from "openai";
import { mockGenerate } from "@/lib/mock-generate";
import { SYSTEM_PROMPT } from "@/lib/prompts";
import type {
  GenerateRequest,
  GenerateResponse,
  ProjectFiles,
} from "@/lib/types";

function extractJson(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new Error("Model did not return JSON");
  }
}

function normalizeFiles(input: unknown, fallback: ProjectFiles): ProjectFiles {
  if (!input || typeof input !== "object") return fallback;
  const entries = Object.entries(input as Record<string, unknown>).filter(
    ([path, value]) =>
      typeof path === "string" &&
      path.startsWith("/") &&
      typeof value === "string" &&
      value.length > 0
  );
  if (!entries.length) return fallback;
  return Object.fromEntries(entries) as ProjectFiles;
}

async function generateWithOpenAI(
  body: GenerateRequest
): Promise<GenerateResponse> {
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const latest =
    [...body.messages].reverse().find((m) => m.role === "user")?.content ?? "";

  const completion = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL || "gpt-4o-mini",
    temperature: 0.4,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: JSON.stringify({
          request: latest,
          history: body.messages.slice(-8),
          currentFiles: body.files,
        }),
      },
    ],
  });

  const raw = completion.choices[0]?.message?.content ?? "{}";
  const parsed = extractJson(raw) as {
    assistantMessage?: string;
    files?: unknown;
  };

  return {
    files: normalizeFiles(parsed.files, body.files),
    assistantMessage:
      parsed.assistantMessage?.trim() ||
      "Updated the preview based on your request.",
    mode: "openai",
  };
}

export async function POST(request: Request) {
  let body: GenerateRequest;
  try {
    body = (await request.json()) as GenerateRequest;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return Response.json({ error: "messages are required" }, { status: 400 });
  }

  const latest =
    [...body.messages].reverse().find((m) => m.role === "user")?.content ?? "";
  if (!latest.trim()) {
    return Response.json({ error: "prompt is empty" }, { status: 400 });
  }

  const files = body.files && typeof body.files === "object" ? body.files : {};

  try {
    if (process.env.OPENAI_API_KEY) {
      const result = await generateWithOpenAI({ ...body, files });
      return Response.json(result satisfies GenerateResponse);
    }
  } catch (error) {
    console.error("OpenAI generate failed, falling back to mock", error);
  }

  const result = mockGenerate(latest, files);
  return Response.json(result);
}
