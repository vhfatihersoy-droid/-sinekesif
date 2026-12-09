"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn, Sparkles } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";

export default function GirisPage() {
  const router = useRouter();
  const { refreshSession, showToast } = useApp();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Giriş yapılamadı.");
        return;
      }
      await refreshSession();
      showToast("Tekrar hoş geldin!", "success");
      router.push("/");
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setEmail("sinefil@sinekesif.com");
    setPassword("demo1234");
  };

  return (
    <div className="mx-auto max-w-md py-8">
      <div className="rounded-3xl border border-white/10 bg-[#121218] p-7 sm:p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-600/20 text-rose-400">
            <LogIn className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-white">Giriş Yap</h1>
          <p className="text-xs text-zinc-400">
            Yorum yazmak, spoiler paylaşmak ve listelerini yönetmek için hesabına gir.
          </p>
        </div>

        {/* Demo Hesap Hızlı Doldur */}
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-amber-400/25 bg-amber-400/10 p-3.5 text-xs">
          <div className="text-amber-200">
            <p className="font-bold">Hızlı Test İçin Demo Hesap</p>
            <p className="text-[11px] text-amber-300/80">
              sinefil@sinekesif.com / demo1234
            </p>
          </div>
          <button
            type="button"
            onClick={fillDemo}
            className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-3 py-1.5 font-bold text-black hover:bg-amber-300"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Doldur
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/50 px-3.5 py-2.5 text-xs font-medium text-rose-200">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="email" className="text-xs font-semibold text-zinc-300">
              E-posta
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ornek@eposta.com"
              className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-amber-400/60 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="password" className="text-xs font-semibold text-zinc-300">
              Şifre
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-amber-400/60 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-rose-600 py-3 text-sm font-bold text-white shadow-lg shadow-rose-900/30 transition hover:bg-rose-500 disabled:opacity-50"
          >
            {loading ? "Giriş Yapılıyor..." : "Giriş Yap"}
          </button>
        </form>

        <p className="text-center text-xs text-zinc-400">
          Henüz hesabın yok mu?{" "}
          <Link href="/kayit" className="font-semibold text-amber-400 hover:underline">
            Hemen Üye Ol
          </Link>
        </p>
      </div>
    </div>
  );
}
