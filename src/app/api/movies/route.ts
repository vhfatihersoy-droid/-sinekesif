import { NextResponse } from "next/server";
import { queryMovies } from "@/lib/services/movie-service";
import type {
  RuntimeBucket,
  SeasonsBucket,
  SeriesStatus,
  SortOption,
} from "@/types/movie";

const VALID_SORTS: SortOption[] = [
  "imdb_desc",
  "imdb_asc",
  "community_desc",
  "newest",
  "oldest",
  "popular",
  "most_commented",
  "runtime_asc",
  "runtime_desc",
];

const VALID_RUNTIMES: RuntimeBucket[] = ["all", "short", "medium", "long"];

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") ?? undefined;
    const genresRaw = searchParams.get("genres");
    const genres = genresRaw
      ? genresRaw.split(",").map((g) => g.trim()).filter(Boolean)
      : [];
    const providersRaw = searchParams.get("providers");
    const providers = providersRaw
      ? providersRaw.split(",").map((p) => p.trim()).filter(Boolean)
      : [];

    const minImdb = parseFloat(searchParams.get("minImdb") ?? "0") || 0;
    const minVotes = parseInt(searchParams.get("minVotes") ?? "0", 10) || undefined;
    const includeIncomplete = searchParams.get("allArchive") === "1";
    const yearFrom = parseInt(searchParams.get("yearFrom") ?? "0", 10) || undefined;
    const yearTo = parseInt(searchParams.get("yearTo") ?? "0", 10) || undefined;
    const rawRuntime = (searchParams.get("runtime") ?? "all") as RuntimeBucket;
    const runtime = VALID_RUNTIMES.includes(rawRuntime) ? rawRuntime : "all";
    const rawSort = (searchParams.get("sort") ?? "imdb_desc") as SortOption;
    const sort = VALID_SORTS.includes(rawSort) ? rawSort : "imdb_desc";
    const page = parseInt(searchParams.get("page") ?? "1", 10) || 1;
    const limit = parseInt(searchParams.get("limit") ?? "16", 10) || 16;

    const rawMedia = (searchParams.get("mediaType") ?? "movie").toLowerCase();
    const mediaType =
      rawMedia === "series" || rawMedia === "all_series"
        ? "ALL_SERIES"
        : rawMedia === "mini" || rawMedia === "mini_series"
          ? "MINI_SERIES"
          : rawMedia === "all"
            ? "ALL"
            : "MOVIE";

    const rawStatus = (searchParams.get("status") ?? "all") as SeriesStatus;
    const seriesStatus: SeriesStatus = [
      "all",
      "ongoing",
      "ended",
      "mini",
      "mini_ended",
    ].includes(rawStatus)
      ? rawStatus
      : "all";

    const rawSeasons = (searchParams.get("seasons") ?? "all") as SeasonsBucket;
    const seasonsBucket: SeasonsBucket = ["all", "single", "short", "long"].includes(
      rawSeasons
    )
      ? rawSeasons
      : "all";

    const result = await queryMovies({
      q,
      genres,
      providers,
      minImdb,
      minVotes,
      includeIncomplete,
      yearFrom,
      yearTo,
      runtime,
      sort,
      page,
      limit,
      mediaType,
      seriesStatus,
      seasonsBucket,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("GET /api/movies error:", error);
    return NextResponse.json(
      { error: "Filmler yüklenirken bir hata oluştu." },
      { status: 500 }
    );
  }
}
