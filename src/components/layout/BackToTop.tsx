"use client";

import React, { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

export function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 480);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label="Yukarı çık"
      title="Yukarı çık"
      className="fixed bottom-20 left-5 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#121218]/90 text-zinc-200 shadow-xl shadow-black/60 backdrop-blur-md transition hover:-translate-y-0.5 hover:border-amber-400/50 hover:text-amber-300 lg:bottom-6"
    >
      <ArrowUp className="h-4 w-4" />
    </button>
  );
}
