import React from "react";
import Link from "next/link";
import { Clapperboard } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-white/10 bg-[#0b0b0f]">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-zinc-400 sm:flex-row sm:px-6">
        <div className="flex items-center gap-2">
          <Clapperboard className="h-4 w-4 text-amber-400" />
          <span className="font-semibold text-zinc-200">SineKeşif</span>
          <span className="text-zinc-600">•</span>
          <span>Sinema severler için akıllı film keşif platformu</span>
        </div>
        <div className="flex flex-wrap items-center gap-5 text-xs">
          <Link href="/" className="hover:text-white transition">
            Keşfet
          </Link>
          <Link href="/koleksiyonlar" className="hover:text-white transition">
            Koleksiyonlar
          </Link>
          <Link href="/karsilastir" className="hover:text-white transition">
            Karşılaştır
          </Link>
          <Link href="/quiz" className="hover:text-white transition">
            SineYarışma
          </Link>
          <Link href="/rehber" className="hover:text-white transition">
            Sinema Rehberi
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
