"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Layers, Sparkles, BookOpen, Bookmark } from "lucide-react";

const MOBILE_ITEMS = [
  { href: "/", label: "Keşfet", icon: Compass },
  { href: "/koleksiyonlar", label: "Seçkiler", icon: Layers },
  { href: "/ne-izlesem", label: "Ne İzlesem", icon: Sparkles },
  { href: "/rehber", label: "Rehber", icon: BookOpen },
  { href: "/listelerim", label: "Listeler", icon: Bookmark },
];

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobil alt gezinme"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#09090B]/92 backdrop-blur-xl lg:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 px-2 py-1.5">
        {MOBILE_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold transition ${
                active
                  ? "text-amber-400"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <span
                className={`flex h-7 w-10 items-center justify-center rounded-full transition ${
                  active ? "bg-amber-400/15" : ""
                }`}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
