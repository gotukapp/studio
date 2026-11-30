import { readMediaObject } from "@/lib/media";

type RouteContext = { params: Promise<{ key: string[] }> };

export async function GET(_request: Request, context: RouteContext) {
  const { key: parts } = await context.params;
  const key = parts.map(decodeURIComponent).join("/");
  const object = await readMediaObject(key);
  if (!object) {
    return new Response("Not found", { status: 404 });
  }

  return new Response(
    new Blob([object.bytes], { type: object.contentType }),
    {
      status: 200,
      headers: {
        "content-type": object.contentType,
        "cache-control": "public, max-age=31536000, immutable",
      },
    }
  );
}
