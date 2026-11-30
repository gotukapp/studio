"use client";

import Image from "next/image";
import Link from "next/link";
import { AppBadges } from "@/components/site/app-badges";
import { useSiteContent } from "@/components/site/content-provider";
import type { Locale } from "@/lib/site-types";

export function HomePage({ locale }: { locale: Locale }) {
  const { content } = useSiteContent();
  const home = content.home[locale];

  return (
    <>
      <section className="relative min-h-[100svh] overflow-hidden">
        <Image
          src={content.images.homeHero}
          alt=""
          fill
          priority
          unoptimized={content.images.homeHero.startsWith("/api/media/")}
          className="object-cover object-[center_30%]"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(10,10,10,0.55)_0%,rgba(10,10,10,0.35)_40%,rgba(10,10,10,0.78)_100%)]" />
        <div className="relative mx-auto flex min-h-[100svh] max-w-6xl flex-col justify-end px-5 pb-16 pt-28 md:px-8 md:pb-20">
          <div className="max-w-2xl animate-in fade-in slide-in-from-bottom-2 duration-700">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F5C518]">
              {home.heroEyebrow}
            </p>
            <h1 className="mt-4 font-[family-name:var(--font-display)] text-5xl font-semibold leading-[1.02] tracking-tight text-white sm:text-6xl md:text-7xl">
              <span className="block text-[#F5C518]">{content.brand.name}</span>
              <span className="mt-2 block text-[0.72em] font-medium text-white">
                {home.heroTitle}
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
              {home.heroSubtitle}
            </p>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/70">
              {home.heroSupport}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href={home.primaryHref}
                className="inline-flex items-center rounded-full bg-[#F5C518] px-5 py-3 text-sm font-semibold text-[#1a1a1a] transition hover:bg-[#ffd84a]"
              >
                {home.primaryCta}
              </Link>
              <Link
                href={home.secondaryHref}
                className="inline-flex items-center rounded-full border border-white/40 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                {home.secondaryCta}
              </Link>
            </div>
            <div className="mt-10">
              <AppBadges locale={locale} />
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#faf8f2] px-5 py-20 md:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="max-w-xl font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-[#1a1a1a] md:text-4xl">
            {home.whyTitle}
          </h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {home.whyItems.map((item, index) => (
              <article
                key={item.title}
                className="animate-in fade-in slide-in-from-bottom-1 duration-500"
                style={{ animationDelay: `${index * 80}ms` }}
              >
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#b45309]">
                  0{index + 1}
                </p>
                <h3 className="mt-3 text-xl font-semibold tracking-tight text-[#1a1a1a]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4b5563]">
                  {item.body}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="overflow-hidden bg-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-20 md:grid-cols-2 md:px-8">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem]">
            <Image
              src={content.images.homeSection}
              alt=""
              fill
              unoptimized={content.images.homeSection.startsWith("/api/media/")}
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 50vw"
            />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#b45309]">
              {content.brand.name}
            </p>
            <h2 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-[#1a1a1a] md:text-4xl">
              {home.aboutTitle}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#4b5563]">
              {home.aboutBody}
            </p>
            <p className="mt-6 text-sm text-[#6b7280]">
              <span className="font-medium text-[#1a1a1a]">
                {locale === "pt" ? "Parceiro oficial: " : "Official partner: "}
              </span>
              {content.brand.partnerName}
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
