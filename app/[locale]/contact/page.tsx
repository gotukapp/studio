import { notFound } from "next/navigation";
import { ContactPage } from "@/components/site/contact-page";
import { getDefaultContent } from "@/lib/site-content";
import { buildPageMetadata } from "@/lib/seo";

export async function generateStaticParams() {
  return [{ locale: "en" }];
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/contact">) {
  const { locale: localeParam } = await params;
  if (localeParam !== "en") return {};
  const content = getDefaultContent();
  const page = content.contact.en;
  return buildPageMetadata({
    locale: "en",
    content,
    title: page.seoTitle,
    description: page.seoDescription,
    path: "/en/contact",
  });
}

export default async function Page({
  params,
}: PageProps<"/[locale]/contact">) {
  const { locale: localeParam } = await params;
  if (localeParam !== "en") notFound();
  return <ContactPage locale="en" />;
}
