import defaultContent from "@/content/site.json";
import type { Locale, SiteContent } from "@/lib/site-types";
import { DEFAULT_LOCALE, LOCALES } from "@/lib/site-types";

export function getDefaultContent(): SiteContent {
  return defaultContent as SiteContent;
}

export function isLocale(value: string): value is Locale {
  return LOCALES.includes(value as Locale);
}

export function localeFromParam(value: string | undefined): Locale {
  if (value && isLocale(value)) return value;
  return DEFAULT_LOCALE;
}

export function alternateLocale(locale: Locale): Locale {
  return locale === "pt" ? "en" : "pt";
}

export function swapLocalePath(pathname: string, next: Locale): string {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 0) return `/${next}`;
  if (isLocale(parts[0])) {
    parts[0] = next;
    // map known slug pairs
    if (parts[1] === "guias" && next === "en") parts[1] = "guides";
    if (parts[1] === "guides" && next === "pt") parts[1] = "guias";
    if (parts[1] === "sobre" && next === "en") parts[1] = "about";
    if (parts[1] === "about" && next === "pt") parts[1] = "sobre";
    if (parts[1] === "contacto" && next === "en") parts[1] = "contact";
    if (parts[1] === "contact" && next === "pt") parts[1] = "contacto";
    return `/${parts.join("/")}`;
  }
  return `/${next}${pathname.startsWith("/") ? pathname : `/${pathname}`}`;
}
