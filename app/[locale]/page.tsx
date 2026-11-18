import { notFound } from "next/navigation";
import { HomePage } from "@/components/site/home-page";
import { getDefaultContent, isLocale } from "@/lib/site-content";
import { buildPageMetadata } from "@/lib/seo";
import type { Locale } from "@/lib/site-types";

export async function generateStaticParams() {
  return [{ locale: "pt" }, { locale: "en" }];
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]">) {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) return {};
  const locale = localeParam as Locale;
  const content = getDefaultContent();
  return buildPageMetadata({
    locale,
    content,
    title: content.seo[locale].title,
    description: content.seo[locale].description,
    path: `/${locale}`,
  });
}

export default async function LocaleHomePage({
  params,
}: PageProps<"/[locale]">) {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) notFound();
  return <HomePage locale={localeParam as Locale} />;
}
