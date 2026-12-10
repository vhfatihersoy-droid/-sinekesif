import React, { Suspense } from "react";
import type { Metadata } from "next";
import { MemberDashboard } from "@/components/account/MemberDashboard";

export const metadata: Metadata = {
  title: "Üye Panelim — Sinema Karnesi, Rozetler ve Hesap Ayarları",
  description:
    "Yıllık film hedefini takip et, sinema rozetlerini gör, yorumlarını düzenle, özel listelerini ve hesap ayarlarını yönet.",
};

export default function HesabimPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <div className="h-48 rounded-3xl border border-white/10 bg-[#121218] animate-pulse" />
          <div className="h-80 rounded-3xl border border-white/10 bg-[#121218] animate-pulse" />
        </div>
      }
    >
      <MemberDashboard />
    </Suspense>
  );
}
