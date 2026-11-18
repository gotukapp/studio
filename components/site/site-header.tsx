"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { useSiteContent } from "@/components/site/content-provider";
import { alternateLocale, swapLocalePath } from "@/lib/site-content";
import type { Locale } from "@/lib/site-types";
import { cn } from "@/lib/utils";

export function SiteHeader({ locale }: { locale: Locale }) {
  const { content } = useSiteContent();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const other = alternateLocale(locale);
  const switchHref = swapLocalePath(pathname || `/${locale}`, other);
  const isHome = pathname === `/${locale}` || pathname === `/${locale}/`;

  return (
    <header
      className={cn(
        "z-40",
        isHome ? "absolute inset-x-0 top-0" : "sticky top-0 bg-[#111111]/95 backdrop-blur"
      )}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 md:px-8">
        <Link href={`/${locale}`} className="flex items-center gap-2.5">
          <span className="grid size-10 place-items-center rounded-2xl bg-[#F5C518] font-[family-name:var(--font-display)] text-lg font-bold text-[#1a1a1a] shadow-sm">
            G
          </span>
          <span className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-white drop-shadow">
            {content.brand.name}
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {content.nav[locale].map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== `/${locale}` && pathname?.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-full px-3 py-1.5 text-sm transition",
                  active
                    ? "bg-white/20 text-white"
                    : "text-white/85 hover:bg-white/10 hover:text-white"
                )}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href={switchHref}
            className="ml-2 rounded-full border border-white/30 px-3 py-1.5 text-xs font-medium uppercase tracking-wide text-white/90 hover:bg-white/10"
          >
            {other}
          </Link>
        </nav>

        <button
          type="button"
          className="grid size-10 place-items-center rounded-xl bg-white/15 text-white md:hidden"
          aria-label="Menu"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {open ? (
        <div className="mx-5 mb-4 rounded-2xl border border-white/20 bg-[#1a1a1a]/95 p-4 backdrop-blur md:hidden">
          <div className="flex flex-col gap-1">
            {content.nav[locale].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm text-white/90 hover:bg-white/10"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href={switchHref}
              onClick={() => setOpen(false)}
              className="mt-1 rounded-xl px-3 py-2.5 text-sm uppercase text-[#F5C518]"
            >
              {other === "pt" ? "Português" : "English"}
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
