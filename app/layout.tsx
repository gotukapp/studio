import type { Metadata } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import { getDefaultContent } from "@/lib/site-content";
import { SITE_URL } from "@/lib/site-url";
import "./globals.css";

const figtree = Figtree({
  variable: "--font-sans",
  subsets: ["latin"],
});

const display = Bricolage_Grotesque({
  variable: "--font-display",
  subsets: ["latin"],
});

const content = getDefaultContent();

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: content.seo.pt.title,
    template: `%s · ${content.brand.name}`,
  },
  description: content.seo.pt.description,
  applicationName: content.brand.name,
  authors: [{ name: content.brand.name }],
  openGraph: {
    type: "website",
    siteName: content.brand.name,
    url: SITE_URL,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt"
      className={`${figtree.variable} ${display.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#faf8f2] font-sans text-[#1a1a1a]">
        {children}
      </body>
    </html>
  );
}
