import { notFound } from "next/navigation";
import { ContentProvider } from "@/components/site/content-provider";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { getDefaultContent, isLocale } from "@/lib/site-content";
import { organizationJsonLd } from "@/lib/seo";
import type { Locale } from "@/lib/site-types";

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) notFound();
  const locale = localeParam as Locale;
  const content = getDefaultContent();

  return (
    <ContentProvider initial={content}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(organizationJsonLd(content)),
        }}
      />
      <div className="flex min-h-screen flex-col">
        <SiteHeader locale={locale} />
        <main className="flex-1">{children}</main>
        <SiteFooter locale={locale} />
      </div>
    </ContentProvider>
  );
}
