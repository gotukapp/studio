import { notFound } from "next/navigation";
import { AboutPage } from "@/components/site/about-page";
import { getDefaultContent } from "@/lib/site-content";
import { buildPageMetadata } from "@/lib/seo";

export async function generateStaticParams() {
  return [{ locale: "en" }];
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/about">) {
  const { locale: localeParam } = await params;
  if (localeParam !== "en") return {};
  const content = getDefaultContent();
  const page = content.about.en;
  return buildPageMetadata({
    locale: "en",
    content,
    title: page.seoTitle,
    description: page.seoDescription,
    path: "/en/about",
  });
}

export default async function Page({
  params,
}: PageProps<"/[locale]/about">) {
  const { locale: localeParam } = await params;
  if (localeParam !== "en") notFound();
  return <AboutPage locale="en" />;
}
