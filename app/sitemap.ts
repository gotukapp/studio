import type { MetadataRoute } from "next";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "https://gotuk.pt";

const routes = [
  { pt: "/pt", en: "/en" },
  { pt: "/pt/gotukers", en: "/en/gotukers" },
  { pt: "/pt/guias", en: "/en/guides" },
  { pt: "/pt/sobre", en: "/en/about" },
  { pt: "/pt/contacto", en: "/en/contact" },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return routes.flatMap((route) => [
    {
      url: `${SITE_URL}${route.pt}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: route.pt === "/pt" ? 1 : 0.8,
      alternates: {
        languages: {
          "pt-PT": `${SITE_URL}${route.pt}`,
          en: `${SITE_URL}${route.en}`,
        },
      },
    },
    {
      url: `${SITE_URL}${route.en}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: route.en === "/en" ? 0.9 : 0.7,
      alternates: {
        languages: {
          "pt-PT": `${SITE_URL}${route.pt}`,
          en: `${SITE_URL}${route.en}`,
        },
      },
    },
  ]);
}
