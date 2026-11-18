import { notFound } from "next/navigation";
import { GuidesPage } from "@/components/site/guides-page";
import { getDefaultContent, isLocale } from "@/lib/site-content";
import { buildPageMetadata } from "@/lib/seo";
import type { Locale } from "@/lib/site-types";

export async function generateStaticParams() {
  return [{ locale: "pt" }];
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/guias">) {
  const { locale: localeParam } = await params;
  if (localeParam !== "pt") return {};
  const content = getDefaultContent();
  const page = content.guides.pt;
  return buildPageMetadata({
    locale: "pt",
    content,
    title: page.seoTitle,
    description: page.seoDescription,
    path: "/pt/guias",
  });
}

export default async function Page({
  params,
}: PageProps<"/[locale]/guias">) {
  const { locale: localeParam } = await params;
  if (localeParam !== "pt") notFound();
  return <GuidesPage locale={"pt" as Locale} />;
}
