"use client";

import { Mail, MessageCircle } from "lucide-react";
import { useSiteContent } from "@/components/site/content-provider";
import type { Locale } from "@/lib/site-types";

export function ContactPage({ locale }: { locale: Locale }) {
  const { content } = useSiteContent();
  const page = content.contact[locale];

  return (
    <section className="bg-[#faf8f2] px-5 pb-20 pt-28 md:px-8">
      <div className="mx-auto max-w-6xl">
        <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold tracking-tight text-[#1a1a1a] md:text-6xl">
          {page.heroTitle}
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#4b5563] md:text-lg">
          {page.heroSubtitle}
        </p>

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          <a
            href={`mailto:${content.brand.email}`}
            className="flex items-start gap-4 rounded-[1.5rem] bg-white p-6 shadow-[0_18px_50px_rgba(0,0,0,0.04)] transition hover:-translate-y-0.5"
          >
            <span className="grid size-11 place-items-center rounded-2xl bg-[#F5C518]">
              <Mail className="size-5 text-[#1a1a1a]" />
            </span>
            <span>
              <span className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#b45309]">
                {page.emailLabel}
              </span>
              <span className="mt-1 block text-lg font-semibold text-[#1a1a1a]">
                {content.brand.email}
              </span>
            </span>
          </a>
          <a
            href={content.brand.whatsappHref}
            target="_blank"
            rel="noreferrer"
            className="flex items-start gap-4 rounded-[1.5rem] bg-white p-6 shadow-[0_18px_50px_rgba(0,0,0,0.04)] transition hover:-translate-y-0.5"
          >
            <span className="grid size-11 place-items-center rounded-2xl bg-[#F5C518]">
              <MessageCircle className="size-5 text-[#1a1a1a]" />
            </span>
            <span>
              <span className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#b45309]">
                {page.whatsappLabel}
              </span>
              <span className="mt-1 block text-lg font-semibold text-[#1a1a1a]">
                {content.brand.whatsapp}
              </span>
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
