/** Client-safe auth constants (no Node/server imports). */
export const ALLOWED_EMAIL_DOMAINS = ["gotuk.pt", "frotaweb.com"] as const;

export function allowedEmailDomainsLabel() {
  return ALLOWED_EMAIL_DOMAINS.map((domain) => `@${domain}`).join(" or ");
}
