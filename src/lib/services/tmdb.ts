import type { CastMember, MovieDTO, TrailerItem } from "@/types/movie";
import { getApiSetting } from "@/lib/services/settings";

const TMDB_BASE = "https://api.themoviedb.org/3";
const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

const GENRE_MAP_TR: Record<number, string> = {
  28: "Aksiyon",
  12: "Macera",
  16: "Animasyon",
  35: "Komedi",
  80: "Suç",
  99: "Belgesel",
  18: "Dram",
  10751: "Aile",
  14: "Fantastik",
  36: "Tarih",
  27: "Korku",
  10402: "Müzik",
  9648: "Gizem",
  10749: "Romantik",
  878: "Bilim Kurgu",
  10770: "TV Filmi",
  53: "Gerilim",
  10752: "Savaş",
  37: "Vahşi Batı",
};

export async function hasTmdbKey(): Promise<boolean> {
  const key = await getApiSetting("TMDB_API_KEY");
  return key.length > 5;
}

async function tmdbFetch<T>(
  path: string,
  params: Record<string, string> = {},
  explicitKey?: string
): Promise<T | null> {
  const apiKey = (explicitKey ?? (await getApiSetting("TMDB_API_KEY"))).trim();
  if (apiKey.length <= 5) return null;

  const url = new URL(`${TMDB_BASE}${path}`);
  url.searchParams.set("api_key", apiKey);
  url.searchParams.set("language", "tr-TR");
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }

  try {
    const res = await fetch(url.toString(), {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function testTmdbConnection(explicitKey?: string): Promise<boolean> {
  const res = await tmdbFetch<{ images?: unknown }>("/configuration", {}, explicitKey);
  return Boolean(res && res.images);
}

interface TmdbMovieDetailResponse {
  id: number;
  imdb_id?: string | null;
  title: string;
  original_title: string;
  overview: string;
  release_date?: string;
  runtime?: number;
  poster_path?: string | null;
  backdrop_path?: string | null;
  genres?: { id: number; name: string }[];
  vote_average?: number;
  vote_count?: number;
  popularity?: number;
  credits?: {
    cast?: { name: string; character: string; profile_path?: string | null }[];
    crew?: { name: string; job: string }[];
  };
  videos?: {
    results?: { key: string; name: string; site: string; type: string }[];
  };
  "watch/providers"?: {
    results?: {
      TR?: {
        flatrate?: { provider_name: string }[];
      };
    };
  };
  similar?: {
    results?: { id: number }[];
  };
}

function inferMoodTags(genres: string[]): string[] {
  const tags = new Set<string>();
  if (genres.includes("Bilim Kurgu") || genres.includes("Gizem")) tags.add("zihin-acici");
  if (genres.includes("Gerilim") || genres.includes("Korku")) tags.add("gerilimli");
  if (genres.includes("Dram") || genres.includes("Romantik")) tags.add("duygusal");
  if (genres.includes("Komedi") || genres.includes("Animasyon")) tags.add("eglenceli");
  if (genres.includes("Macera") || genres.includes("Fantastik") || genres.includes("Tarih")) {
    tags.add("epiks");
  }
  if (genres.includes("Suç") || genres.includes("Korku")) tags.add("karanlik");
  if (tags.size === 0) tags.add("zihin-acici");
  return Array.from(tags);
}

export async function fetchTmdbMovieDetail(tmdbId: number): Promise<MovieDTO | null> {
  const data = await tmdbFetch<TmdbMovieDetailResponse>(`/movie/${tmdbId}`, {
    append_to_response: "credits,videos,watch/providers,similar",
    include_video_language: "tr,en,null",
  });
  if (!data) return null;

  const year = data.release_date ? parseInt(data.release_date.slice(0, 4), 10) || 2020 : 2020;
  const genres =
    data.genres?.map((g) => GENRE_MAP_TR[g.id] ?? g.name).filter(Boolean) ?? [];
  const director =
    data.credits?.crew?.find((c) => c.job === "Director")?.name ?? "Bilinmiyor";
  const cast: CastMember[] = (data.credits?.cast ?? []).slice(0, 8).map((c) => ({
    name: c.name,
    character: c.character,
    profileUrl: c.profile_path ? `${TMDB_IMAGE_BASE}/w185${c.profile_path}` : null,
  }));

  const trailers: TrailerItem[] = (data.videos?.results ?? [])
    .filter((v) => v.site === "YouTube" && ["Trailer", "Teaser", "Clip"].includes(v.type))
    .slice(0, 4)
    .map((v, idx) => ({
      key: v.key,
      name:
        v.type === "Trailer"
          ? idx === 0
            ? "Resmi Fragman"
            : `Fragman ${idx + 1}`
          : v.type === "Teaser"
            ? "Ön Tanıtım"
            : "Klip",
      type: v.type === "Trailer" ? "Fragman" : v.type === "Teaser" ? "Ön Tanıtım" : "Klip",
      site: "YouTube",
    }));

  const rawProviders = data["watch/providers"]?.results?.TR?.flatrate ?? [];
  const providers = Array.from(
    new Set(
      rawProviders.map((p) =>
        p.provider_name
          .replace("Amazon Prime Video", "Prime Video")
          .replace("Disney Plus", "Disney+")
      )
    )
  );

  const similarIds = (data.similar?.results ?? []).slice(0, 6).map((s) => s.id);
  const audience = genres.includes("Animasyon")
    ? ["tek", "arkadas", "aile"]
    : genres.includes("Korku")
      ? ["tek", "arkadas"]
      : ["tek", "arkadas"];

  return {
    id: data.id,
    imdbId: data.imdb_id ?? null,
    title: data.title,
    originalTitle: data.original_title,
    overview: data.overview || "Bu film için Türkçe özet henüz eklenmemiş.",
    releaseYear: year,
    runtime: data.runtime || 120,
    posterUrl: data.poster_path
      ? `${TMDB_IMAGE_BASE}/w500${data.poster_path}`
      : "",
    backdropUrl: data.backdrop_path
      ? `${TMDB_IMAGE_BASE}/w1280${data.backdrop_path}`
      : "",
    genres,
    providers,
    cast,
    director,
    trailers,
    imdbRating: Number((data.vote_average ?? 7.0).toFixed(1)),
    imdbVotes: data.vote_count ?? 0,
    tmdbRating: Number((data.vote_average ?? 7.0).toFixed(1)),
    metacriticScore: null,
    communityRating: 0,
    commentCount: 0,
    popularity: data.popularity ?? 50,
    moodTags: inferMoodTags(genres),
    audience,
    similarIds,
  };
}

export async function searchTmdbMovies(query: string): Promise<number[]> {
  const data = await tmdbFetch<{ results?: { id: number }[] }>("/search/movie", {
    query,
    include_adult: "false",
  });
  return (data?.results ?? []).slice(0, 6).map((r) => r.id);
}

export async function fetchTmdbListIds(
  category: "popular" | "top_rated" | "now_playing",
  limit = 10
): Promise<number[]> {
  const data = await tmdbFetch<{ results?: { id: number }[] }>(
    `/movie/${category}`,
    { page: "1", region: "TR" }
  );
  return (data?.results ?? []).slice(0, limit).map((r) => r.id);
}

export async function findTmdbIdByImdbId(imdbId: string): Promise<number | null> {
  if (!imdbId) return null;
  const data = await tmdbFetch<{ movie_results?: { id: number }[] }>(
    `/find/${encodeURIComponent(imdbId)}`,
    { external_source: "imdb_id" }
  );
  return data?.movie_results?.[0]?.id ?? null;
}
