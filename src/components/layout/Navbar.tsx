"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  Sparkles,
  Bookmark,
  LogOut,
  User as UserIcon,
  Star,
  X,
  Menu,
  ShieldCheck,
  Layers,
  BookOpen,
  Calendar,
  Tv,
  LayoutDashboard,
  MessageSquare,
  Settings,
  ChevronDown,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { getMediaHref, isSeriesItem, type MovieDTO } from "@/types/movie";
import { MoviePoster } from "@/components/movies/MoviePoster";
import { CommandSearchModal } from "@/components/layout/CommandSearchModal";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { getAvatarGradient } from "@/lib/avatar";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useApp();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MovieDTO[]>([]);
  const [searching, setSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // ⌘K / Ctrl+K küresel klavye kısayolu
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setDropdownOpen(false);
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Debounce anlık arama
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }

    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/movies/search?q=${encodeURIComponent(trimmed)}`
        );
        if (res.ok) {
          const data = (await res.json()) as { items?: MovieDTO[] };
          setResults(data.items ?? []);
          setDropdownOpen(true);
        }
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [query]);

  // Dışarı tıklayınca arama listesini ve üye menüsünü kapat
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      setDropdownOpen(false);
      router.push(`/?q=${encodeURIComponent(query.trim())}#kesfet`);
    }
  };

  const navLinks = [
    { href: "/", label: "Filmler" },
    { href: "/diziler", label: "Diziler", icon: Tv },
    { href: "/yillar", label: "Yıllar", icon: Calendar },
    { href: "/koleksiyonlar", label: "Koleksiyonlar", icon: Layers },
    { href: "/rehber", label: "Rehber", icon: BookOpen },
    { href: "/ne-izlesem", label: "Ne İzlesem?", icon: Sparkles },
    { href: "/listelerim", label: "Listelerim", icon: Bookmark },
    ...(user?.role === "ADMIN"
      ? [{ href: "/admin", label: "Yönetim", icon: ShieldCheck }]
      : []),
  ];

  return (
    <>
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#09090B]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {/* Logo */}
        <Link href="/" className="shrink-0" aria-label="FilmRehberi Ana Sayfa">
          <BrandLogo variant="full" />
        </Link>

        {/* Anlık Arama Çubuğu */}
        <div ref={searchRef} className="relative flex-1 max-w-md hidden md:block">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setDropdownOpen(true);
              }}
              onFocus={() => results.length > 0 && setDropdownOpen(true)}
              placeholder="Film, dizi, yönetmen veya oyuncu ara..."
              className="w-full rounded-xl border border-white/10 bg-[#121218] py-2 pl-10 pr-16 text-sm text-zinc-100 placeholder:text-zinc-500 transition focus:border-amber-400/60 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
            />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setResults([]);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setDropdownOpen(false);
                  setCommandOpen(true);
                }}
                title="Hızlı arama penceresini aç (⌘K)"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md border border-white/15 bg-white/5 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-300 transition hover:border-amber-400/50 hover:text-amber-300"
              >
                ⌘K
              </button>
            )}
          </form>

          {/* Anlık Sonuçlar Dropdown */}
          {dropdownOpen && query.trim().length >= 2 && (
            <div className="absolute left-0 right-0 top-full mt-2 overflow-hidden rounded-2xl border border-white/15 bg-[#121218] shadow-2xl">
              {searching ? (
                <div className="p-4 text-center text-xs text-zinc-400">
                  Aranıyor...
                </div>
              ) : results.length === 0 ? (
                <div className="p-4 text-center text-xs text-zinc-400">
                  &ldquo;{query}&rdquo; için eşleşen film bulunamadı.
                </div>
              ) : (
                <div className="divide-y divide-white/5 max-h-96 overflow-y-auto">
                  {results.map((m) => (
                    <Link
                      key={m.id}
                      href={getMediaHref(m)}
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-3 p-2.5 transition hover:bg-white/5"
                    >
                      <MoviePoster
                        src={m.posterUrl}
                        alt={m.title}
                        year={m.releaseYear}
                        className="h-14 w-10 shrink-0 rounded-md object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-sm font-semibold text-white">
                            {m.title}
                          </p>
                          {isSeriesItem(m) && (
                            <span className="shrink-0 rounded bg-indigo-600/80 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-white">
                              Dizi
                            </span>
                          )}
                        </div>
                        <p className="truncate text-xs text-zinc-400">
                          {m.releaseYear}
                          {isSeriesItem(m) && m.seasonsCount
                            ? ` • ${m.seasonsCount} Sezon`
                            : m.director && m.director !== "IMDb Kayıtlı"
                              ? ` • ${m.director}`
                              : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 rounded-md bg-amber-400/15 px-2 py-0.5 text-xs font-bold text-amber-400">
                        <Star className="h-3 w-3 fill-amber-400" />
                        {m.imdbRating.toFixed(1)}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Masaüstü Navigasyon & Kullanıcı */}
        <nav className="hidden lg:flex items-center gap-1">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-white/10 text-white"
                    : "text-zinc-300 hover:bg-white/5 hover:text-white"
                }`}
              >
                {Icon && <Icon className="h-4 w-4 text-amber-400" />}
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden lg:flex items-center gap-2">
          {user ? (
            <div ref={userMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((v) => !v)}
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-sm font-semibold text-zinc-100 transition hover:border-amber-400/40 hover:bg-white/10"
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br ${getAvatarGradient(
                    user.avatarUrl
                  )} text-xs font-extrabold text-white`}
                >
                  {user.username.slice(0, 1).toUpperCase()}
                </span>
                <span>{user.username}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-zinc-400 transition ${
                    userMenuOpen ? "rotate-180 text-amber-400" : ""
                  }`}
                />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-full mt-2 w-60 overflow-hidden rounded-2xl border border-white/15 bg-[#121218]/95 p-2 shadow-2xl shadow-black/80 backdrop-blur-xl">
                  <div className="border-b border-white/10 px-3 py-2.5">
                    <p className="truncate text-sm font-bold text-white">
                      {user.username}
                    </p>
                    <p className="truncate text-[11px] text-zinc-400">{user.email}</p>
                  </div>

                  <div className="py-1 space-y-0.5 text-xs font-semibold">
                    <Link
                      href="/hesabim"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-zinc-200 transition hover:bg-white/10 hover:text-amber-300"
                    >
                      <LayoutDashboard className="h-4 w-4 text-amber-400" />
                      Üye Panelim &amp; Rozetler
                    </Link>
                    <Link
                      href={`/profil/${encodeURIComponent(user.username)}`}
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-zinc-200 transition hover:bg-white/10 hover:text-white"
                    >
                      <UserIcon className="h-4 w-4 text-sky-400" />
                      Herkese Açık Profilim
                    </Link>
                    <Link
                      href="/listelerim"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-zinc-200 transition hover:bg-white/10 hover:text-white"
                    >
                      <Bookmark className="h-4 w-4 text-emerald-400" />
                      Listelerim &amp; Özel Seçkiler
                    </Link>
                    <Link
                      href="/hesabim?tab=yorumlar"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-zinc-200 transition hover:bg-white/10 hover:text-white"
                    >
                      <MessageSquare className="h-4 w-4 text-purple-400" />
                      Yorumlarım &amp; Puanlarım
                    </Link>
                    <Link
                      href="/hesabim?tab=ayarlar"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-zinc-200 transition hover:bg-white/10 hover:text-white"
                    >
                      <Settings className="h-4 w-4 text-zinc-400" />
                      Hesap &amp; Güvenlik Ayarları
                    </Link>
                    {user.role === "ADMIN" && (
                      <Link
                        href="/admin"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-amber-300 transition hover:bg-amber-400/10"
                      >
                        <ShieldCheck className="h-4 w-4 text-amber-400" />
                        Yönetim Paneli
                      </Link>
                    )}
                  </div>

                  <div className="border-t border-white/10 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        void logout();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/15"
                    >
                      <LogOut className="h-4 w-4" />
                      Çıkış Yap
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link
                href="/giris"
                className="rounded-xl px-3.5 py-2 text-sm font-medium text-zinc-300 transition hover:bg-white/5 hover:text-white"
              >
                Giriş Yap
              </Link>
              <Link
                href="/kayit"
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-rose-900/30 transition hover:bg-rose-500"
              >
                Üye Ol
              </Link>
            </>
          )}
        </div>

        {/* Mobil Hızlı Arama & Menü Butonları */}
        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="rounded-xl border border-white/10 p-2 text-zinc-300 transition hover:border-amber-400/50 hover:text-amber-300"
            aria-label="Hızlı Arama"
          >
            <Search className="h-5 w-5" />
          </button>
          <button
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="rounded-xl border border-white/10 p-2 text-zinc-300"
            aria-label="Menüyü Aç"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobil Açılır Menü */}
      {mobileMenuOpen && (
        <div className="border-t border-white/10 bg-[#0d0d12] px-4 py-4 lg:hidden space-y-3">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Film, dizi, yönetmen veya oyuncu ara..."
              className="w-full rounded-xl border border-white/10 bg-[#121218] py-2 pl-9 pr-4 text-sm text-zinc-100"
            />
          </form>
          <div className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2 text-sm font-medium text-zinc-200 hover:bg-white/5"
              >
                {link.label}
              </Link>
            ))}
          </div>
          <div className="flex items-center gap-2 border-t border-white/10 pt-3">
            {user ? (
              <div className="flex w-full items-center justify-between gap-2">
                <Link
                  href="/hesabim"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-400/10 px-3 py-1.5 text-xs font-bold text-amber-300"
                >
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  Üye Panelim ({user.username})
                </Link>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    void logout();
                  }}
                  className="rounded-lg bg-white/10 px-3 py-1.5 text-xs text-rose-300"
                >
                  Çıkış Yap
                </button>
              </div>
            ) : (
              <>
                <Link
                  href="/giris"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 rounded-xl border border-white/10 py-2 text-center text-sm font-medium text-zinc-200"
                >
                  Giriş Yap
                </Link>
                <Link
                  href="/kayit"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 rounded-xl bg-rose-600 py-2 text-center text-sm font-semibold text-white"
                >
                  Üye Ol
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>

    <CommandSearchModal open={commandOpen} onClose={() => setCommandOpen(false)} />
    </>
  );
}
