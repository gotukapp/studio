import { notFound } from "next/navigation";
import { AboutPage } from "@/components/site/about-page";
import { getDefaultContent } from "@/lib/site-content";
import { buildPageMetadata } from "@/lib/seo";

export async function generateStaticParams() {
  return [{ locale: "pt" }];
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/sobre">) {
  const { locale: localeParam } = await params;
  if (localeParam !== "pt") return {};
  const content = getDefaultContent();
  const page = content.about.pt;
  return buildPageMetadata({
    locale: "pt",
    content,
    title: page.seoTitle,
    description: page.seoDescription,
    path: "/pt/sobre",
  });
}

export default async function Page({
  params,
}: PageProps<"/[locale]/sobre">) {
  const { locale: localeParam } = await params;
  if (localeParam !== "pt") notFound();
  return <AboutPage locale="pt" />;
}
