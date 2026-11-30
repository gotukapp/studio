/** Client-safe media URL helpers (no Node.js APIs). */

export function publicMediaPath(key: string) {
  return `/api/media/${key.split("/").map(encodeURIComponent).join("/")}`;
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
