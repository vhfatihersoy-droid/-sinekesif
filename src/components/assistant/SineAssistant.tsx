"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  X,
  Send,
  Play,
  Star,
  Clock,
  Bot,
  ArrowUpRight,
} from "lucide-react";
import type { MovieDTO } from "@/types/movie";
import { useApp } from "@/components/providers/AppProvider";
import { MoviePoster } from "@/components/movies/MoviePoster";
import { formatRuntime } from "@/lib/utils";

interface AssistantPick {
  movie: MovieDTO;
  reason: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  picks?: AssistantPick[];
}

const QUICK_PROMPTS = [
  "Interstellar gibi zihin açıcı bilim kurgu",
  "Netflix'te IMDb 8.5 üstü gerilim",
  "2 saatten kısa keyifli bir film",
  "Nuri Bilge Ceylan tarzı Türk sineması",
];

export function SineAssistant() {
  const { openTrailer } = useApp();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Merhaba! Ben SineAsistan. Nasıl bir film izlemek istediğini doğal cümlelerle yaz (ör. \"Netflix'te 8.5 üstü ters köşeli gerilim\" veya \"Başlangıç gibi bilim kurgu\"), sana anında nokta atışı 3 film önereyim.",
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    setTimeout(() => {
      scrollRef.current?.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }, 50);

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });
      const data = (await res.json()) as {
        reply?: string;
        picks?: AssistantPick[];
        error?: string;
      };

      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: data.reply ?? data.error ?? "Bir hata oluştu.",
        picks: data.picks,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          text: "Bağlantı hatası oluştu, lütfen tekrar dene.",
        },
      ]);
    } finally {
      setLoading(false);
      setTimeout(() => {
        scrollRef.current?.scrollTo({
          top: scrollRef.current.scrollHeight,
          behavior: "smooth",
        });
      }, 80);
    }
  };

  return (
    <>
      {/* Yüzen Asistan Butonu */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-rose-600 via-rose-500 to-amber-500 px-4 py-3 text-sm font-bold text-white shadow-2xl shadow-rose-900/50 transition hover:scale-105 hover:brightness-110"
          aria-label="SineAsistan Film Öneri Sohbetini Aç"
        >
          <Sparkles className="h-4 w-4" />
          <span>SineAsistan</span>
        </button>
      )}

      {/* Sohbet Çekmecesi */}
      {open && (
        <aside className="fixed bottom-4 right-4 z-50 flex h-[600px] max-h-[85vh] w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#111117]/95 shadow-2xl shadow-black/90 backdrop-blur-xl">
          {/* Üst Bar */}
          <div className="flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-rose-600/20 via-[#151520] to-amber-500/15 px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-rose-600 to-amber-500 text-white shadow-md">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-white">SineAsistan</h2>
                <p className="text-[11px] text-emerald-400">
                  Akıllı Film Öneri Asistanı
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-xl p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-white"
              aria-label="Asistanı Kapat"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Mesaj Akışı */}
          <div
            ref={scrollRef}
            className="flex-1 space-y-4 overflow-y-auto p-4"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    msg.role === "user"
                      ? "bg-rose-600 text-white rounded-br-sm"
                      : "border border-white/10 bg-zinc-900/90 text-zinc-200 rounded-bl-sm"
                  }`}
                >
                  {msg.text}
                </div>

                {/* Önerilen Film Kartları */}
                {msg.picks && msg.picks.length > 0 && (
                  <div className="mt-2.5 w-full space-y-2">
                    {msg.picks.map((pick) => (
                      <div
                        key={pick.movie.id}
                        className="flex gap-3 rounded-2xl border border-white/10 bg-zinc-950/90 p-2.5 transition hover:border-amber-400/40"
                      >
                        <Link
                          href={`/film/${pick.movie.id}`}
                          onClick={() => setOpen(false)}
                          className="shrink-0"
                        >
                          <MoviePoster
                            src={pick.movie.posterUrl}
                            alt={pick.movie.title}
                            year={pick.movie.releaseYear}
                            className="h-20 w-14 rounded-lg object-cover"
                          />
                        </Link>
                        <div className="min-w-0 flex-1 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between gap-1">
                              <Link
                                href={`/film/${pick.movie.id}`}
                                onClick={() => setOpen(false)}
                                className="truncate text-xs font-bold text-white hover:text-amber-400"
                              >
                                {pick.movie.title}
                              </Link>
                              <span className="inline-flex items-center gap-0.5 rounded bg-[#F5C518]/15 px-1.5 py-0.5 text-[10px] font-extrabold text-[#F5C518] shrink-0">
                                <Star className="h-2.5 w-2.5 fill-[#F5C518]" />
                                {pick.movie.imdbRating.toFixed(1)}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-zinc-400 line-clamp-2">
                              {pick.reason}
                            </p>
                          </div>

                          <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px]">
                            <span className="inline-flex items-center gap-1 text-zinc-500">
                              <Clock className="h-2.5 w-2.5" />
                              {pick.movie.releaseYear} • {formatRuntime(pick.movie.runtime)}
                            </span>
                            <div className="flex items-center gap-1.5">
                              {pick.movie.trailers.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => openTrailer(pick.movie)}
                                  className="inline-flex items-center gap-1 rounded-md bg-rose-600/90 px-2 py-1 font-semibold text-white hover:bg-rose-500"
                                >
                                  <Play className="h-2.5 w-2.5 fill-current" />
                                  Fragman
                                </button>
                              )}
                              <Link
                                href={`/film/${pick.movie.id}`}
                                onClick={() => setOpen(false)}
                                className="inline-flex items-center gap-0.5 rounded-md border border-white/10 bg-white/5 px-2 py-1 font-semibold text-zinc-200 hover:bg-white/10"
                              >
                                Detay
                                <ArrowUpRight className="h-2.5 w-2.5" />
                              </Link>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-zinc-900 px-3.5 py-2 text-xs text-zinc-400">
                <Sparkles className="h-3.5 w-3.5 animate-spin text-amber-400" />
                En uygun filmler seçiliyor...
              </div>
            )}
          </div>

          {/* Hızlı Öneri Çipleri */}
          {messages.length <= 2 && (
            <div className="flex flex-wrap gap-1.5 border-t border-white/5 bg-zinc-950/60 px-3.5 py-2.5">
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => void sendPrompt(qp)}
                  className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-zinc-300 transition hover:border-amber-400/50 hover:text-amber-300"
                >
                  {qp}
                </button>
              ))}
            </div>
          )}

          {/* Mesaj Girişi */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendPrompt(input);
            }}
            className="flex items-center gap-2 border-t border-white/10 bg-zinc-950 p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ne izlemek istersin? (Örn: IMDb 8.5+ gerilim)"
              className="flex-1 rounded-xl border border-white/10 bg-[#121218] px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-amber-400/60 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || input.trim().length < 2}
              className="rounded-xl bg-rose-600 p-2.5 text-white transition hover:bg-rose-500 disabled:opacity-40"
              aria-label="Gönder"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
