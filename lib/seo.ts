import type { Metadata } from "next";
import type { Locale, SiteContent } from "@/lib/site-types";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
  "https://gotuk.pt";

export function absoluteUrl(path: string) {
  if (path.startsWith("http")) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export function buildPageMetadata({
  locale,
  content,
  title,
  description,
  path,
}: {
  locale: Locale;
  content: SiteContent;
  title: string;
  description: string;
  path: string;
}): Metadata {
  const url = absoluteUrl(path);
  const alt = locale === "pt" ? "en" : "pt";
  const altPath = path.replace(`/${locale}`, `/${alt}`);

  return {
    title,
    description,
    keywords: content.seo[locale].keywords,
    alternates: {
      canonical: url,
      languages: {
        "pt-PT": absoluteUrl(path.replace(`/${locale}`, "/pt")),
        en: absoluteUrl(altPath.includes(`/${alt}`) ? altPath : `/${alt}`),
        "x-default": absoluteUrl("/pt"),
      },
    },
    openGraph: {
      type: "website",
      locale: locale === "pt" ? "pt_PT" : "en_GB",
      url,
      siteName: content.brand.name,
      title,
      description,
      images: [
        {
          url: absoluteUrl("/gotuk/hero.webp"),
          width: 1600,
          height: 2400,
          alt: content.brand.name,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [absoluteUrl("/gotuk/hero.webp")],
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export function organizationJsonLd(content: SiteContent) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: content.brand.name,
    url: SITE_URL,
    email: content.brand.email,
    telephone: content.brand.whatsapp,
    areaServed: "Lisbon, Portugal",
    description: content.seo.en.description,
  };
}
