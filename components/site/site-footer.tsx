"use client";

import Link from "next/link";
import { AppVersion } from "@/components/app-version";
import { useSiteContent } from "@/components/site/content-provider";
import type { Locale } from "@/lib/site-types";

export function SiteFooter({ locale }: { locale: Locale }) {
  const { content } = useSiteContent();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-black/5 bg-[#111111] text-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 md:grid-cols-[1.4fr_1fr] md:px-8">
        <div>
          <p className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
            {content.brand.name}
          </p>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-white/70">
            {content.footer[locale].blurb}
          </p>
          <p className="mt-4 text-xs text-white/45">
            © {year} {content.brand.name}. {content.footer[locale].rights}
          </p>
          <AppVersion tone="dark" className="mt-2 block" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-[0.14em] text-[#F5C518]">
              {locale === "pt" ? "Navegação" : "Navigate"}
            </p>
            <div className="mt-3 flex flex-col gap-2">
              {content.nav[locale].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="text-sm text-white/75 hover:text-white"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.14em] text-[#F5C518]">
              {locale === "pt" ? "Contacto" : "Contact"}
            </p>
            <div className="mt-3 flex flex-col gap-2 text-sm text-white/75">
              <a href={`mailto:${content.brand.email}`} className="hover:text-white">
                {content.brand.email}
              </a>
              <a
                href={content.brand.whatsappHref}
                className="hover:text-white"
                target="_blank"
                rel="noreferrer"
              >
                {content.brand.whatsapp}
              </a>
              <Link href="/admin" className="pt-2 text-[#F5C518] hover:underline">
                {locale === "pt" ? "Admin" : "Admin"}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
