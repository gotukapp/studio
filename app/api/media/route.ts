import { requireSessionUser } from "@/lib/auth";
import {
  MEDIA_ALLOWED_TYPES,
  MEDIA_MAX_BYTES,
  storeMediaObject,
} from "@/lib/media";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const user = await requireSessionUser(request);
  if (user instanceof Response) return user;

  const limited = await checkRateLimit(`media-upload:${user.id}`);
  if (!limited.ok) {
    return Response.json(
      { error: "Too many uploads. Try again shortly." },
      {
        status: 429,
        headers: {
          "retry-after": String(limited.retryAfterSec),
          "cache-control": "private, no-store",
        },
      }
    );
  }

  const contentType = request.headers.get("content-type") || "";
  if (!contentType.includes("multipart/form-data")) {
    return Response.json(
      { error: "Expected multipart/form-data with a file field" },
      { status: 400 }
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "Invalid multipart body" }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return Response.json({ error: "file is required" }, { status: 400 });
  }

  const type = file.type || "application/octet-stream";
  if (!MEDIA_ALLOWED_TYPES.has(type)) {
    return Response.json(
      { error: "Unsupported file type. Use JPEG, PNG, WebP, or GIF." },
      { status: 415 }
    );
  }
  if (file.size > MEDIA_MAX_BYTES) {
    return Response.json({ error: "File too large (max 4MB)." }, { status: 413 });
  }

  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const stored = await storeMediaObject({
      userId: user.id,
      bytes,
      contentType: type,
    });
    return Response.json({
      url: stored.url,
      key: stored.key,
      contentType: stored.contentType,
      name: file.name,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Upload failed";
    return Response.json({ error: message }, { status: 500 });
  }
}
