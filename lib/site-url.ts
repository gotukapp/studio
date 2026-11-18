/** Canonical production origin for GoTuk (customer domain). */
export const SITE_URL = (
  process.env.APP_URL ||
  process.env.SITE_URL ||
  "https://gotuk.pt"
).replace(/\/$/, "");

export function absoluteUrl(path: string) {
  if (path.startsWith("http")) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
