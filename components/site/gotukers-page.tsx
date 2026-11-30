"use client";

import Image from "next/image";
import { AppBadges } from "@/components/site/app-badges";
import { useSiteContent } from "@/components/site/content-provider";
import type { Locale } from "@/lib/site-types";

export function GotukersPage({ locale }: { locale: Locale }) {
  const { content } = useSiteContent();
  const page = content.gotukers[locale];

  return (
    <>
      <section className="relative min-h-[70svh] overflow-hidden bg-[#1a1a1a]">
        <Image
          src={content.images.gotukersHero}
          alt=""
          fill
          priority
          unoptimized={content.images.gotukersHero.startsWith("/api/media/")}
          className="object-cover opacity-55"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1a1a1a] via-[#1a1a1a]/55 to-[#1a1a1a]/30" />
        <div className="relative mx-auto flex min-h-[70svh] max-w-6xl flex-col justify-end px-5 pb-14 pt-28 md:px-8">
          <h1 className="max-w-3xl font-[family-name:var(--font-display)] text-4xl font-semibold tracking-tight text-white md:text-6xl">
            {page.heroTitle}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/80 md:text-lg">
            {page.heroSubtitle}
          </p>
          <div className="mt-8">
            <AppBadges locale={locale} />
          </div>
        </div>
      </section>

      <section className="bg-[#faf8f2] px-5 py-16 md:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-[#1a1a1a]">
            {page.optionsTitle}
          </h2>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {page.options.map((item) => (
              <article
                key={item.title}
                className="rounded-[1.5rem] bg-white p-6 shadow-[0_18px_50px_rgba(0,0,0,0.04)]"
              >
                <h3 className="text-xl font-semibold text-[#1a1a1a]">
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

      <section className="bg-white px-5 py-16 md:px-8">
        <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-[0.9fr_1.1fr] md:items-center">
          <div className="relative mx-auto aspect-square w-full max-w-md">
            <Image
              src={content.images.gotukersFeature}
              alt="GoTuk tuk-tuk"
              fill
              unoptimized={content.images.gotukersFeature.startsWith(
                "/api/media/"
              )}
              className="object-contain"
              sizes="400px"
            />
          </div>
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-[#1a1a1a]">
              {page.stepsTitle}
            </h2>
            <ol className="mt-6 space-y-4">
              {page.steps.map((step, index) => (
                <li key={step} className="flex gap-4">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#F5C518] text-sm font-bold text-[#1a1a1a]">
                    {index + 1}
                  </span>
                  <p className="pt-1 text-sm leading-relaxed text-[#374151]">
                    {step}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="bg-[#111111] px-5 py-16 text-white md:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight">
            {page.highlightsTitle}
          </h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {page.highlights.map((item) => (
              <article key={item.title} className="rounded-2xl bg-white/5 p-5">
                <h3 className="text-lg font-semibold text-[#F5C518]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-white/75">
                  {item.body}
                </p>
              </article>
            ))}
          </div>
          <div className="mt-12 max-w-3xl">
            <h3 className="text-xl font-semibold">{page.sustainTitle}</h3>
            <p className="mt-3 text-sm leading-relaxed text-white/75">
              {page.sustainBody}
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
