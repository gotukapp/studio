import { notFound } from "next/navigation";
import { GotukersPage } from "@/components/site/gotukers-page";
import { getDefaultContent, isLocale } from "@/lib/site-content";
import { buildPageMetadata } from "@/lib/seo";
import type { Locale } from "@/lib/site-types";

export async function generateStaticParams() {
  return [{ locale: "pt" }, { locale: "en" }];
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/gotukers">) {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) return {};
  const locale = localeParam as Locale;
  const content = getDefaultContent();
  const page = content.gotukers[locale];
  return buildPageMetadata({
    locale,
    content,
    title: page.seoTitle,
    description: page.seoDescription,
    path: `/${locale}/gotukers`,
  });
}

export default async function Page({
  params,
}: PageProps<"/[locale]/gotukers">) {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) notFound();
  return <GotukersPage locale={localeParam as Locale} />;
}
