import type { SiteContent } from "@/lib/site-types";

const BLOCKED = /^(javascript|data|vbscript|file):/i;

/** Allow http(s), mailto, tel, relative paths, and in-page hashes. */
export function sanitizeHref(value: unknown): string {
  if (typeof value !== "string") return "#";
  const trimmed = value.trim();
  if (!trimmed) return "#";
  if (BLOCKED.test(trimmed)) return "#";
  if (/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(trimmed)) return trimmed;
  return "#";
}

function mapNav(
  items: SiteContent["nav"]["pt"]
): SiteContent["nav"]["pt"] {
  return items.map((item) => ({
    ...item,
    href: sanitizeHref(item.href),
  }));
}

/** Strip unsafe URL schemes from model-produced site content. */
export function sanitizeSiteContent(content: SiteContent): SiteContent {
  return {
    ...content,
    brand: {
      ...content.brand,
      whatsappHref: sanitizeHref(content.brand.whatsappHref),
      appStoreUrl: sanitizeHref(content.brand.appStoreUrl),
      playStoreUrl: sanitizeHref(content.brand.playStoreUrl),
    },
    nav: {
      pt: mapNav(content.nav.pt),
      en: mapNav(content.nav.en),
    },
    home: {
      pt: {
        ...content.home.pt,
        primaryHref: sanitizeHref(content.home.pt.primaryHref),
        secondaryHref: sanitizeHref(content.home.pt.secondaryHref),
      },
      en: {
        ...content.home.en,
        primaryHref: sanitizeHref(content.home.en.primaryHref),
        secondaryHref: sanitizeHref(content.home.en.secondaryHref),
      },
    },
  };
}
