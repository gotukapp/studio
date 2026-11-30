export type Locale = "pt" | "en";

export type NavItem = { href: string; label: string };

export type TextBlock = { title: string; body: string };

export type SiteImages = {
  homeHero: string;
  homeSection: string;
  aboutHero: string;
  gotukersHero: string;
  gotukersFeature: string;
  guidesHero: string;
};

export type SiteContent = {
  brand: {
    name: string;
    tagline: Record<Locale, string>;
    email: string;
    whatsapp: string;
    whatsappHref: string;
    appStoreUrl: string;
    playStoreUrl: string;
    partnerName: string;
  };
  images: SiteImages;
  seo: Record<
    Locale,
    { title: string; description: string; keywords: string[] }
  >;
  nav: Record<Locale, NavItem[]>;
  home: Record<
    Locale,
    {
      heroEyebrow: string;
      heroTitle: string;
      heroSubtitle: string;
      heroSupport: string;
      primaryCta: string;
      primaryHref: string;
      secondaryCta: string;
      secondaryHref: string;
      whyTitle: string;
      whyItems: TextBlock[];
      aboutTitle: string;
      aboutBody: string;
    }
  >;
  gotukers: Record<
    Locale,
    {
      seoTitle: string;
      seoDescription: string;
      heroTitle: string;
      heroSubtitle: string;
      optionsTitle: string;
      options: TextBlock[];
      stepsTitle: string;
      steps: string[];
      highlightsTitle: string;
      highlights: TextBlock[];
      sustainTitle: string;
      sustainBody: string;
    }
  >;
  guides: Record<
    Locale,
    {
      seoTitle: string;
      seoDescription: string;
      heroTitle: string;
      heroSubtitle: string;
      stepsTitle: string;
      steps: TextBlock[];
    }
  >;
  about: Record<
    Locale,
    {
      seoTitle: string;
      seoDescription: string;
      heroTitle: string;
      heroSubtitle: string;
      missionTitle: string;
      missionBody: string;
      valuesTitle: string;
      values: TextBlock[];
      socialTitle: string;
      socialBody: string;
    }
  >;
  contact: Record<
    Locale,
    {
      seoTitle: string;
      seoDescription: string;
      heroTitle: string;
      heroSubtitle: string;
      emailLabel: string;
      whatsappLabel: string;
    }
  >;
  footer: Record<Locale, { blurb: string; rights: string }>;
};

export const LOCALES: Locale[] = ["pt", "en"];
export const DEFAULT_LOCALE: Locale = "pt";
export const CONTENT_STORAGE_KEY = "gotuk:site-content";
