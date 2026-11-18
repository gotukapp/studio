"use client";

import Image from "next/image";
import { useSiteContent } from "@/components/site/content-provider";
import type { Locale } from "@/lib/site-types";

export function AppBadges({ locale }: { locale: Locale }) {
  const { content } = useSiteContent();
  const label =
    locale === "pt" ? "Descarrega a aplicação" : "Download the app";

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-medium text-white/80">{label}</p>
      <div className="flex flex-wrap items-center gap-3">
        <a
          href={content.brand.appStoreUrl}
          target="_blank"
          rel="noreferrer"
          className="transition hover:opacity-90"
        >
          <Image
            src="/gotuk/badge-apple.svg"
            alt="App Store"
            width={140}
            height={42}
            className="h-11 w-auto"
          />
        </a>
        <a
          href={content.brand.playStoreUrl}
          target="_blank"
          rel="noreferrer"
          className="transition hover:opacity-90"
        >
          <Image
            src="/gotuk/badge-google.svg"
            alt="Google Play"
            width={150}
            height={42}
            className="h-11 w-auto"
          />
        </a>
      </div>
    </div>
  );
}
