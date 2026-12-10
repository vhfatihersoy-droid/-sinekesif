import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { EDITORIAL_COLLECTIONS } from "@/lib/collections";
import { ensureCatalogPopulated, mapCacheToDTO } from "@/lib/services/movie-service";
import type { MovieDTO } from "@/types/movie";

const TURKISH_COLLECTION_IDS = new Set(
  EDITORIAL_COLLECTIONS.find((c) => c.slug === "turk-sinemasi-odullu-secki")?.movieIds ?? []
);

const TURKISH_DIRECTORS = [
  "nuri bilge ceylan",
  "emin alper",
  "zeki demirkubuz",
  "semih kaplanoğlu",
  "fatih akın",
  "yavuz turgul",
  "çağan ırmak",
  "ferzan özpetek",
  "tolga karaçelik",
  "mehmet ada öztekin",
  "can ulkay",
  "selman nacar",
];

function isTurkishMovie(movie: MovieDTO): boolean {
  if (TURKISH_COLLECTION_IDS.has(movie.id)) return true;
  if (!movie.director || movie.director === "IMDb Kayıtlı" || movie.director === "Bilinmiyor") {
    return false;
  }
  const directorLower = movie.director.toLocaleLowerCase("tr-TR");
  if (TURKISH_DIRECTORS.some((d) => directorLower.includes(d))) return true;
  // Yönetmen adı Türkçe'ye özgü harfler (ğ, ı, ş, İ, Ş, Ğ) içeriyorsa yerli yapımdır
  return /[ğışĞİŞ]/.test(movie.director);
}

const assistantSchema = z.object({
  message: z.string().trim().min(2, "Lütfen ne izlemek istediğini kısaca yaz.").max(400),
});

interface MatchResult {
  movie: MovieDTO;
  score: number;
  reason: string;
}

const GENRE_KEYWORDS: Record<string, string[]> = {
  "Bilim Kurgu": ["bilim kurgu", "sci-fi", "uzay", "gelecek", "yapay zeka", "robot", "distopya", "zaman"],
  Gerilim: ["gerilim", "tansiyon", "heyecan", "psikolojik", "ters köşe", "ters kose", "sürükleyici", "surukleyici"],
  Dram: ["dram", "duygusal", "ağlatan", "aglatan", "derin", "hayat", "gerçekçi", "sanat"],
  Aksiyon: ["aksiyon", "dövüş", "dovus", "tempolu", "patlama", "macera", "süper kahraman"],
  Suç: ["suç", "suc", "mafya", "dedektif", "polisiye", "katil", "gangster"],
  Gizem: ["gizem", "bulmaca", "sır", "merak", "şaşırtıcı", "sasirtici"],
  Komedi: ["komedi", "komik", "eğlenceli", "eglenceli", "güldüren", "keyifli", "hafif"],
  Animasyon: ["animasyon", "anime", "çizgi", "cizgi", "miyazaki", "pixar"],
  Fantastik: ["fantastik", "büyü", "buyu", "orta dünya", "epik", "ejderha"],
  Korku: ["korku", "ürpertici", "urpertici", "korkunç", "gerilmek"],
  Romantik: ["romantik", "aşk", "ask", "sevgi", "ayrılık"],
  Tarih: ["tarih", "savaş", "savas", "biyografi"],
};

const MOOD_KEYWORDS: Record<string, string[]> = {
  "zihin-acici": ["zihin", "akıl", "akil", "düşündüren", "dusunduren", "beyin", "felsefi", "ters köşe", "ters kose"],
  gerilimli: ["geril", "nefes kes", "heyecan", "kalp"],
  duygusal: ["duygusal", "ağla", "agla", "hüzün", "huzun", "dokunaklı"],
  eglenceli: ["eğlen", "eglen", "kafa dağıt", "kafa dagit", "mod yükselt", "keyifli", "rahat"],
  epiks: ["epik", "görkemli", "destansı", "devasa", "sinematik"],
  karanlik: ["karanlık", "karanlik", "noir", "kasvetli", "sert"],
};

const PROVIDER_KEYWORDS: Record<string, string[]> = {
  Netflix: ["netflix"],
  "Prime Video": ["prime", "amazon"],
  "Disney+": ["disney"],
  MUBI: ["mubi"],
  "Apple TV+": ["apple"],
  BluTV: ["blutv", "blu tv"],
};

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = assistantSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Geçersiz mesaj." },
        { status: 400 }
      );
    }

    await ensureCatalogPopulated();
    const rows = await prisma.movieCache.findMany({
      where: { imdbVotes: { gte: 5000 } },
      orderBy: [{ popularity: "desc" }, { imdbRating: "desc" }],
      take: 300,
    });
    const movies = rows.map(mapCacheToDTO);

    const text = parsed.data.message.toLocaleLowerCase("tr-TR");

    // IMDb eşiği çıkarımı (örn. "8.5 üstü", "imdb 8+")
    const imdbMatch = text.match(/(\d[.,]\d|\b[789]\b)\s*(?:üstü|ustu|\+|ve üzeri|uzeri|puan)/);
    const minImdb = imdbMatch ? parseFloat(imdbMatch[1].replace(",", ".")) : 0;

    // Süre çıkarımı
    const wantsShort =
      text.includes("kısa") ||
      text.includes("kisa") ||
      text.includes("2 saatten az") ||
      text.includes("2 saatten kısa") ||
      text.includes("120 dk");
    const wantsLong = text.includes("uzun") || text.includes("destansı") || text.includes("epik");

    // İzleme ortamı
    const wantsFamily = text.includes("aile") || text.includes("çocuk") || text.includes("cocuk");
    const wantsFriends = text.includes("arkadaş") || text.includes("arkadas") || text.includes("sevgili") || text.includes("partner");

    // Türk sineması / dönem
    const wantsTurkish = text.includes("türk") || text.includes("turk") || text.includes("yerli") || text.includes("ceylan");
    const wants90s = text.includes("90") || text.includes("klasik");
    const wantsRecent = text.includes("yeni") || text.includes("güncel") || text.includes("guncel") || text.includes("son yıl") || text.includes("202");

    // Referans film algılama ("Interstellar gibi", "Inception tarzı")
    const referencedMovie = movies.find(
      (m) =>
        text.includes(m.title.toLocaleLowerCase("tr-TR")) ||
        text.includes(m.originalTitle.toLocaleLowerCase("tr-TR"))
    );

    const detectedGenres = Object.entries(GENRE_KEYWORDS)
      .filter(([, kws]) => kws.some((k) => text.includes(k)))
      .map(([g]) => g);

    const detectedMoods = Object.entries(MOOD_KEYWORDS)
      .filter(([, kws]) => kws.some((k) => text.includes(k)))
      .map(([m]) => m);

    const detectedProviders = Object.entries(PROVIDER_KEYWORDS)
      .filter(([, kws]) => kws.some((k) => text.includes(k)))
      .map(([p]) => p);

    const scored: MatchResult[] = movies
      .filter((m) => !referencedMovie || m.id !== referencedMovie.id)
      .map((movie) => {
        let score = movie.imdbRating * 2;
        const reasons: string[] = [];

        // Referans filme benzerlik
        if (referencedMovie) {
          if (referencedMovie.similarIds.includes(movie.id)) {
            score += 45;
            reasons.push(`${referencedMovie.title} sevenlerin en çok beğendiği filmlerden`);
          }
          const sharedGenres = movie.genres.filter((g) => referencedMovie.genres.includes(g));
          if (sharedGenres.length > 0) {
            score += sharedGenres.length * 10;
          }
          if (movie.director === referencedMovie.director) {
            score += 22;
            reasons.push(`Aynı yönetmen (${movie.director}) imzası taşıyor`);
          }
        }

        // Yönetmen veya oyuncu doğrudan geçtiyse
        const directorLast = movie.director.toLocaleLowerCase("tr-TR").split(" ").pop() ?? "";
        if (
          directorLast.length > 3 &&
          movie.director !== "IMDb Kayıtlı" &&
          movie.director !== "Bilinmiyor" &&
          text.includes(directorLast)
        ) {
          score += 50;
          reasons.push(`${movie.director} yönetmenliğinde`);
        }
        for (const actor of movie.cast) {
          const last = actor.name.toLocaleLowerCase("tr-TR").split(" ").pop() ?? "___";
          if (last.length > 3 && text.includes(last)) {
            score += 40;
            reasons.push(`${actor.name} başrolde`);
          }
        }

        // Tür eşleşmesi
        const matchedGenres = movie.genres.filter((g) => detectedGenres.includes(g));
        if (matchedGenres.length > 0) {
          score += matchedGenres.length * 24;
          reasons.push(`${matchedGenres.join(" & ")} türünde tam aradığın çizgide`);
        }

        // Ruh hali eşleşmesi
        const matchedMoods = movie.moodTags.filter((mt) => detectedMoods.includes(mt));
        if (matchedMoods.length > 0) {
          score += matchedMoods.length * 20;
        }

        // Platform eşleşmesi
        const matchedProviders = movie.providers.filter((p) => detectedProviders.includes(p));
        if (matchedProviders.length > 0) {
          score += 28;
          reasons.push(`${matchedProviders.join(", ")} üzerinde hemen izlenebilir`);
        } else if (detectedProviders.length > 0) {
          score -= 18;
        }

        // IMDb filtresi
        if (minImdb > 0) {
          if (movie.imdbRating >= minImdb) {
            score += 22;
            reasons.push(`IMDb ${movie.imdbRating.toFixed(1)} puanıyla beklentini aşıyor`);
          } else {
            score -= 30;
          }
        }

        // Süre tercihi
        if (wantsShort) {
          if (movie.runtime <= 118) {
            score += 24;
            reasons.push(`${movie.runtime} dakikalık ideal süresiyle sıkmadan akıyor`);
          } else {
            score -= 18;
          }
        } else if (wantsLong && movie.runtime >= 150) {
          score += 15;
        }

        if (wantsFamily && movie.audience.includes("aile")) {
          score += 25;
          reasons.push("Ailece izlemek için harika bir seçim");
        }
        if (wantsFriends && movie.audience.includes("arkadas")) {
          score += 12;
        }

        if (wantsTurkish && isTurkishMovie(movie)) {
          score += 55;
          reasons.push("Türk sinemasının ödüllü başyapıtlarından");
        }
        if (wants90s && movie.releaseYear >= 1990 && movie.releaseYear <= 1999) {
          score += 22;
          reasons.push(`${movie.releaseYear} yapımı kült 90'lar klasiği`);
        }
        if (wantsRecent && movie.releaseYear >= 2020) {
          score += 24;
          reasons.push(`${movie.releaseYear} yapımı güncel bir sinema deneyimi`);
        }

        if (reasons.length === 0) {
          reasons.push(
            `IMDb ${movie.imdbRating.toFixed(1)} puanı ve ${movie.genres.slice(0, 2).join(" / ")} atmosferiyle güçlü bir öneri`
          );
        }

        return {
          movie,
          score,
          reason: reasons[0],
        };
      })
      .sort((a, b) => b.score - a.score);

    const picks = scored.slice(0, 3);

    const introParts: string[] = [];
    if (referencedMovie) {
      introParts.push(`**${referencedMovie.title}** tadında`);
    }
    if (detectedGenres.length > 0) {
      introParts.push(detectedGenres.join(", ").toLocaleLowerCase("tr-TR"));
    }
    if (detectedProviders.length > 0) {
      introParts.push(`${detectedProviders.join(" / ")} kataloğunda yer alan`);
    }
    if (minImdb > 0) {
      introParts.push(`IMDb ${minImdb.toFixed(1)}+`);
    }
    if (wantsShort) {
      introParts.push("2 saatten kısa");
    }

    const reply =
      introParts.length > 0
        ? `İsteğine göre (${introParts.join(" • ")}) senin için en uyumlu 3 filmi seçtim:`
        : "Senin için FilmRehberi kataloğundan öne çıkan 3 güçlü tavsiye hazırladım:";

    return NextResponse.json({
      reply,
      picks: picks.map((p) => ({
        movie: p.movie,
        reason: p.reason,
      })),
    });
  } catch (error) {
    console.error("POST /api/assistant error:", error);
    return NextResponse.json(
      { error: "Asistan şu an yanıt veremiyor." },
      { status: 500 }
    );
  }
}
