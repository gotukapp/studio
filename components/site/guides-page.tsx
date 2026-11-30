"use client";

import Image from "next/image";
import { useSiteContent } from "@/components/site/content-provider";
import type { Locale } from "@/lib/site-types";

export function GuidesPage({ locale }: { locale: Locale }) {
  const { content } = useSiteContent();
  const page = content.guides[locale];

  return (
    <>
      <section className="relative min-h-[60svh] overflow-hidden bg-[#1a1a1a]">
        <Image
          src={content.images.guidesHero}
          alt=""
          fill
          priority
          unoptimized={content.images.guidesHero.startsWith("/api/media/")}
          className="object-cover opacity-50"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1a1a1a] via-[#1a1a1a]/70 to-transparent" />
        <div className="relative mx-auto flex min-h-[60svh] max-w-6xl flex-col justify-end px-5 pb-14 pt-28 md:px-8">
          <h1 className="max-w-2xl font-[family-name:var(--font-display)] text-4xl font-semibold tracking-tight text-white md:text-6xl">
            {page.heroTitle}
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-white/80 md:text-lg">
            {page.heroSubtitle}
          </p>
        </div>
      </section>

      <section className="bg-[#faf8f2] px-5 py-16 md:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-[#1a1a1a]">
            {page.stepsTitle}
          </h2>
          <div className="mt-8 grid gap-4">
            {page.steps.map((step, index) => (
              <article
                key={step.title}
                className="grid gap-3 rounded-[1.25rem] bg-white p-5 md:grid-cols-[auto_1fr] md:items-start md:gap-6 md:p-6"
              >
                <span className="grid size-10 place-items-center rounded-2xl bg-[#F5C518] font-bold text-[#1a1a1a]">
                  {index + 1}
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-[#1a1a1a]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4b5563]">
                    {step.body}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
