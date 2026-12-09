"use client";

import React, { useState } from "react";
import { Share2, Check } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";

export function ShareProfileButton({ username }: { username: string }) {
  const { showToast } = useApp();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const url = `${window.location.origin}/profil/${encodeURIComponent(username)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      showToast("Profil & liste bağlantısı panoya kopyalandı!", "success");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      showToast(url, "info");
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      className="inline-flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-400/10 px-4 py-2 text-xs font-bold text-amber-300 transition hover:bg-amber-400/20"
    >
      {copied ? (
        <>
          <Check className="h-4 w-4 text-emerald-400" />
          Link Kopyalandı
        </>
      ) : (
        <>
          <Share2 className="h-4 w-4" />
          Profil &amp; Listeyi Paylaş
        </>
      )}
    </button>
  );
}
