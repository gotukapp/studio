"use client";

import Image from "next/image";
import { useSiteContent } from "@/components/site/content-provider";
import type { Locale } from "@/lib/site-types";

export function AboutPage({ locale }: { locale: Locale }) {
  const { content } = useSiteContent();
  const page = content.about[locale];

  return (
    <>
      <section className="relative min-h-[55svh] overflow-hidden bg-[#1a1a1a]">
        <Image
          src={content.images.aboutHero}
          alt=""
          fill
          priority
          unoptimized={content.images.aboutHero.startsWith("/api/media/")}
          className="object-cover opacity-60"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-[#1a1a1a]/45" />
        <div className="relative mx-auto flex min-h-[55svh] max-w-6xl flex-col justify-end px-5 pb-14 pt-28 md:px-8">
          <h1 className="max-w-3xl font-[family-name:var(--font-display)] text-4xl font-semibold tracking-tight text-white md:text-6xl">
            {page.heroTitle}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/85 md:text-lg">
            {page.heroSubtitle}
          </p>
        </div>
      </section>

      <section className="bg-[#faf8f2] px-5 py-16 md:px-8">
        <div className="mx-auto max-w-6xl grid gap-12 md:grid-cols-2">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-[#1a1a1a]">
              {page.missionTitle}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#4b5563]">
              {page.missionBody}
            </p>
          </div>
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-[#1a1a1a]">
              {page.valuesTitle}
            </h2>
            <div className="mt-5 space-y-4">
              {page.values.map((value) => (
                <div key={value.title}>
                  <h3 className="font-semibold text-[#1a1a1a]">{value.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#4b5563]">
                    {value.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="mx-auto mt-14 max-w-6xl rounded-[1.75rem] bg-[#111111] px-6 py-10 text-white md:px-10">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight md:text-3xl">
            {page.socialTitle}
          </h2>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-white/75 md:text-base">
            {page.socialBody}
          </p>
        </div>
      </section>
    </>
  );
}
