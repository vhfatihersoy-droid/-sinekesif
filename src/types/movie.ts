export interface CastMember {
  name: string;
  character: string;
  profileUrl?: string | null;
}

export interface TrailerItem {
  key: string; // YouTube video ID
  name: string;
  type: "Fragman" | "Ön Tanıtım" | "Teaser" | "Klip";
  site: "YouTube";
}

export interface MovieDTO {
  id: number; // TMDB ID
  imdbId: string | null;
  title: string;
  originalTitle: string;
  overview: string;
  releaseYear: number;
  runtime: number;
  posterUrl: string;
  backdropUrl: string;
  genres: string[];
  providers: string[];
  cast: CastMember[];
  director: string;
  trailers: TrailerItem[];
  imdbRating: number;
  imdbVotes: number;
  tmdbRating: number;
  metacriticScore: number | null;
  communityRating: number;
  commentCount: number;
  popularity: number;
  moodTags: string[];
  audience: string[];
  similarIds: number[];
}

export type SortOption =
  | "imdb_desc"
  | "imdb_asc"
  | "community_desc"
  | "newest"
  | "oldest"
  | "popular"
  | "most_commented"
  | "runtime_asc"
  | "runtime_desc";

export type RuntimeBucket = "all" | "short" | "medium" | "long";

export interface MovieFilterParams {
  q?: string;
  genres?: string[];
  minImdb?: number;
  yearFrom?: number;
  yearTo?: number;
  runtime?: RuntimeBucket;
  providers?: string[];
  sort?: SortOption;
  page?: number;
  limit?: number;
}

export interface CommentUserDTO {
  id: string;
  username: string;
  avatarUrl: string | null;
}

export interface CommentDTO {
  id: string;
  movieId: number;
  parentId: string | null;
  rating: number | null;
  content: string;
  isSpoiler: boolean;
  upvotesCount: number;
  userHasUpvoted: boolean;
  createdAt: string;
  user: CommentUserDTO;
  replies: CommentDTO[];
}

export type ListType = "WATCHLIST" | "WATCHED" | "FAVORITE";

export interface SessionUser {
  id: string;
  email: string;
  username: string;
  avatarUrl: string | null;
  role: string;
}

export interface WizardRecommendation {
  movie: MovieDTO;
  matchScore: number;
  reasons: string[];
}

export const ALL_GENRES = [
  "Bilim Kurgu",
  "Dram",
  "Gerilim",
  "Aksiyon",
  "Suç",
  "Gizem",
  "Macera",
  "Komedi",
  "Animasyon",
  "Fantastik",
  "Tarih",
  "Romantik",
  "Korku",
] as const;

export const ALL_PROVIDERS = [
  "Netflix",
  "Prime Video",
  "Disney+",
  "MUBI",
  "Apple TV+",
  "BluTV",
] as const;

export const SORT_LABELS: Record<SortOption, string> = {
  imdb_desc: "IMDb Puanı (En Yüksek)",
  imdb_asc: "IMDb Puanı (En Düşük)",
  community_desc: "Topluluk Puanı (En Yüksek)",
  popular: "En Popüler",
  most_commented: "En Çok Yorumlanan",
  newest: "Vizyon Tarihi (En Yeni)",
  oldest: "Vizyon Tarihi (En Eski)",
  runtime_asc: "Süre (En Kısa)",
  runtime_desc: "Süre (En Uzun)",
};
