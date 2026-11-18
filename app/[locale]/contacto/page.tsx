import { notFound } from "next/navigation";
import { ContactPage } from "@/components/site/contact-page";
import { getDefaultContent } from "@/lib/site-content";
import { buildPageMetadata } from "@/lib/seo";

export async function generateStaticParams() {
  return [{ locale: "pt" }];
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/contacto">) {
  const { locale: localeParam } = await params;
  if (localeParam !== "pt") return {};
  const content = getDefaultContent();
  const page = content.contact.pt;
  return buildPageMetadata({
    locale: "pt",
    content,
    title: page.seoTitle,
    description: page.seoDescription,
    path: "/pt/contacto",
  });
}

export default async function Page({
  params,
}: PageProps<"/[locale]/contacto">) {
  const { locale: localeParam } = await params;
  if (localeParam !== "pt") notFound();
  return <ContactPage locale="pt" />;
}
