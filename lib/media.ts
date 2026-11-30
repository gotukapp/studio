import { mkdirSync } from "node:fs";
import { writeFile, readFile, access } from "node:fs/promises";
import { dirname, join } from "node:path";
import { randomUUID } from "node:crypto";

export const MEDIA_MAX_BYTES = 4 * 1024 * 1024;
export const MEDIA_ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

type R2ObjectBody = {
  arrayBuffer: () => Promise<ArrayBuffer>;
  httpMetadata?: { contentType?: string };
};

type R2Bucket = {
  put: (
    key: string,
    value: ArrayBuffer | Uint8Array,
    options?: { httpMetadata?: { contentType?: string } }
  ) => Promise<unknown>;
  get: (key: string) => Promise<R2ObjectBody | null>;
};

function extensionFor(type: string) {
  switch (type) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    case "image/gif":
      return "gif";
    default:
      return "bin";
  }
}

async function getR2(): Promise<R2Bucket | null> {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const { env } = await getCloudflareContext({ async: true });
    const binding = (env as { MEDIA?: R2Bucket }).MEDIA;
    return binding ?? null;
  } catch {
    return null;
  }
}

function localPathFor(key: string) {
  return join(process.cwd(), ".data", "uploads", key);
}

export function publicMediaPath(key: string) {
  return `/api/media/${key.split("/").map(encodeURIComponent).join("/")}`;
}

export async function storeMediaObject(input: {
  userId: string;
  bytes: Uint8Array;
  contentType: string;
}): Promise<{ key: string; url: string; contentType: string }> {
  if (!MEDIA_ALLOWED_TYPES.has(input.contentType)) {
    throw new Error("Unsupported file type. Use JPEG, PNG, WebP, or GIF.");
  }
  if (input.bytes.byteLength > MEDIA_MAX_BYTES) {
    throw new Error("File too large (max 4MB).");
  }

  const key = `uploads/${input.userId}/${randomUUID()}.${extensionFor(input.contentType)}`;
  const r2 = await getR2();

  if (r2) {
    await r2.put(key, input.bytes, {
      httpMetadata: { contentType: input.contentType },
    });
  } else {
    const path = localPathFor(key);
    mkdirSync(dirname(path), { recursive: true });
    await writeFile(path, input.bytes);
  }

  return {
    key,
    url: publicMediaPath(key),
    contentType: input.contentType,
  };
}

export async function readMediaObject(
  key: string
): Promise<{ bytes: Uint8Array; contentType: string } | null> {
  if (!key.startsWith("uploads/") || key.includes("..")) return null;

  const r2 = await getR2();
  if (r2) {
    const object = await r2.get(key);
    if (!object) return null;
    const buffer = await object.arrayBuffer();
    return {
      bytes: new Uint8Array(buffer),
      contentType: object.httpMetadata?.contentType || "application/octet-stream",
    };
  }

  const path = localPathFor(key);
  try {
    await access(path);
  } catch {
    return null;
  }
  const bytes = new Uint8Array(await readFile(path));
  const ext = key.split(".").pop()?.toLowerCase();
  const contentType =
    ext === "png"
      ? "image/png"
      : ext === "webp"
        ? "image/webp"
        : ext === "gif"
          ? "image/gif"
          : "image/jpeg";
  return { bytes, contentType };
}

/** Allow same-origin media paths and bundled public assets. */
export function sanitizeMediaUrl(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith("/gotuk/")) return trimmed;
  if (trimmed.startsWith("/api/media/uploads/")) return trimmed;
  if (/^https:\/\//i.test(trimmed)) return trimmed;
  return fallback;
}
