import React from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/layout/BrandLogo";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-white/10 bg-[#0b0b0f]">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 pb-24 pt-8 text-sm text-zinc-400 sm:flex-row sm:px-6 lg:pb-8">
        <div className="flex items-center gap-2.5">
          <Link href="/" aria-label="FilmRehberi Ana Sayfa">
            <BrandLogo variant="compact" />
          </Link>
          <span className="text-zinc-600">•</span>
          <span>Film ve dizi severler için akıllı keşif platformu</span>
        </div>
        <div className="flex flex-wrap items-center gap-5 text-xs">
          <Link href="/" className="hover:text-white transition">
            Filmler
          </Link>
          <Link href="/diziler" className="hover:text-white transition">
            Diziler
          </Link>
          <Link href="/yillar" className="hover:text-white transition">
            Yıllar
          </Link>
          <Link href="/koleksiyonlar" className="hover:text-white transition">
            Koleksiyonlar
          </Link>
          <Link href="/rehber" className="hover:text-white transition">
            Film &amp; Dizi Rehberi
          </Link>
          <Link href="/ne-izlesem" className="hover:text-white transition">
            Ne İzlesem?
          </Link>
          <Link href="/listelerim" className="hover:text-white transition">
            Listelerim
          </Link>
        </div>
      </div>
    </footer>
  );
}
