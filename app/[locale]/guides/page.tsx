import { notFound } from "next/navigation";
import { GuidesPage } from "@/components/site/guides-page";
import { getDefaultContent, isLocale } from "@/lib/site-content";
import { buildPageMetadata } from "@/lib/seo";
import type { Locale } from "@/lib/site-types";

export async function generateStaticParams() {
  return [{ locale: "en" }];
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/guides">) {
  const { locale: localeParam } = await params;
  if (localeParam !== "en") return {};
  const content = getDefaultContent();
  const page = content.guides.en;
  return buildPageMetadata({
    locale: "en",
    content,
    title: page.seoTitle,
    description: page.seoDescription,
    path: "/en/guides",
  });
}

export default async function Page({
  params,
}: PageProps<"/[locale]/guides">) {
  const { locale: localeParam } = await params;
  if (localeParam !== "en") notFound();
  return <GuidesPage locale={"en" as Locale} />;
}
