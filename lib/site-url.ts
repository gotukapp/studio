/** Canonical production origin for this deployment. */
export const SITE_URL = (
  process.env.APP_URL ||
  process.env.SITE_URL ||
  "https://web.gotuk.pt"
).replace(/\/$/, "");

export function absoluteUrl(path: string) {
  if (path.startsWith("http")) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
