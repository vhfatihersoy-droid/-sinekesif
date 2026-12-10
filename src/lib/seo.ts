import type { CommentDTO, MovieDTO } from "@/types/movie";
import type { CinemaGuideArticle, EditorialCollection } from "@/lib/collections";
import type { PersonFilmography } from "@/lib/services/person-service";

export function getSiteUrl(): string {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL || "").trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  const vercel = (process.env.VERCEL_URL || "").trim();
  if (vercel) {
    const withProto = vercel.startsWith("http") ? vercel : `https://${vercel}`;
    return withProto.replace(/\/+$/, "");
  }
  return "http://localhost:3000";
}

/**
 * JSON-LD içine gömülen HTML kapanış etiketi/XSS riskini önlemek için `<` karakterini kaçırır.
 */
export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function buildWebsiteJsonLd(): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "FilmRehberi",
    alternateName: "FilmRehberi — Film ve Dizi Önerileri, Fragmanlar ve IMDb Sıralamaları",
    url: siteUrl,
    inLanguage: "tr-TR",
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteUrl}/?q={search_term_string}#kesfet`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildBreadcrumbJsonLd(
  items: { name: string; path: string }[]
): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: `${siteUrl}${item.path}`,
    })),
  };
}

export function buildMovieJsonLd(
  movie: MovieDTO,
  comments: CommentDTO[] = []
): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const isSeries = movie.mediaType === "SERIES" || movie.mediaType === "MINI_SERIES";
  const movieUrl = `${siteUrl}${isSeries ? "/dizi" : "/film"}/${movie.id}`;
  const hasRealDirector =
    Boolean(movie.director) &&
    movie.director !== "IMDb Kayıtlı" &&
    movie.director !== "Bilinmiyor";

  const nonSpoilerReviews = comments
    .filter((c) => !c.isSpoiler && c.rating !== null && c.content.trim().length >= 10)
    .slice(0, 3)
    .map((c) => ({
      "@type": "Review",
      author: {
        "@type": "Person",
        name: c.user.username,
      },
      datePublished: c.createdAt.slice(0, 10),
      reviewBody: c.content,
      reviewRating: {
        "@type": "Rating",
        ratingValue: c.rating,
        bestRating: 10,
        worstRating: 1,
      },
    }));

  const primaryTrailer = movie.trailers[0];

  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": isSeries ? "TVSeries" : "Movie",
    "@id": movieUrl,
    url: movieUrl,
    name: movie.title,
    ...(isSeries ? { startDate: `${movie.releaseYear}-01-01` } : {}),
    ...(isSeries && movie.endYear ? { endDate: `${movie.endYear}-12-31` } : {}),
    ...(isSeries && movie.seasonsCount ? { numberOfSeasons: movie.seasonsCount } : {}),
    ...(isSeries && movie.episodesCount ? { numberOfEpisodes: movie.episodesCount } : {}),
    ...(movie.originalTitle && movie.originalTitle !== movie.title
      ? { alternateName: movie.originalTitle }
      : {}),
    description: movie.overview,
    ...(movie.posterUrl ? { image: movie.posterUrl } : {}),
    datePublished: `${movie.releaseYear}-01-01`,
    ...(movie.runtime > 0 ? { duration: `PT${movie.runtime}M` } : {}),
    genre: movie.genres,
    inLanguage: "tr",
    ...(movie.imdbId ? { sameAs: `https://www.imdb.com/title/${movie.imdbId}/` } : {}),
    ...(hasRealDirector
      ? {
          director: {
            "@type": "Person",
            name: movie.director,
            url: `${siteUrl}/kisi/${encodeURIComponent(movie.director)}`,
          },
        }
      : {}),
    ...(movie.cast.length > 0
      ? {
          actor: movie.cast.slice(0, 8).map((actor) => ({
            "@type": "Person",
            name: actor.name,
            url: `${siteUrl}/kisi/${encodeURIComponent(actor.name)}`,
          })),
        }
      : {}),
    ...(movie.imdbRating > 0 && movie.imdbVotes > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: Number(movie.imdbRating.toFixed(1)),
            ratingCount: movie.imdbVotes,
            bestRating: 10,
            worstRating: 1,
          },
        }
      : movie.communityRating > 0 && movie.commentCount > 0
        ? {
            aggregateRating: {
              "@type": "AggregateRating",
              ratingValue: Number(movie.communityRating.toFixed(1)),
              ratingCount: movie.commentCount,
              bestRating: 10,
              worstRating: 1,
            },
          }
        : {}),
    ...(primaryTrailer
      ? {
          trailer: {
            "@type": "VideoObject",
            name: `${movie.title} — ${primaryTrailer.name}`,
            description: `${movie.title} (${movie.releaseYear}) resmi fragmanı`,
            thumbnailUrl: `https://i.ytimg.com/vi/${primaryTrailer.key}/hqdefault.jpg`,
            uploadDate: `${movie.releaseYear}-01-01`,
            embedUrl: `https://www.youtube-nocookie.com/embed/${primaryTrailer.key}`,
            contentUrl: `https://www.youtube.com/watch?v=${primaryTrailer.key}`,
          },
        }
      : {}),
    ...(nonSpoilerReviews.length > 0 ? { review: nonSpoilerReviews } : {}),
  };

  return data;
}

export function buildPersonJsonLd(
  person: PersonFilmography
): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const personUrl = `${siteUrl}/kisi/${encodeURIComponent(person.name)}`;
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": personUrl,
    url: personUrl,
    name: person.name,
    jobTitle: person.roles.join(" / "),
    ...(person.profileUrl ? { image: person.profileUrl } : {}),
    description: `${person.name} filmografisi: FilmRehberi arşivinde ${person.totalMovies} film, ortalama IMDb ${person.avgImdb.toFixed(1)}.`,
  };
}

export function buildArticleJsonLd(
  guide: CinemaGuideArticle,
  coverUrl?: string
): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const articleUrl = `${siteUrl}/rehber/${guide.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": articleUrl,
    mainEntityOfPage: articleUrl,
    headline: guide.title,
    description: guide.subtitle,
    ...(coverUrl ? { image: coverUrl } : {}),
    datePublished: guide.publishedAt,
    inLanguage: "tr-TR",
    author: {
      "@type": "Person",
      name: guide.author,
      url: `${siteUrl}/profil/${encodeURIComponent(guide.author)}`,
    },
    publisher: {
      "@type": "Organization",
      name: "FilmRehberi",
      url: siteUrl,
    },
  };
}

export function buildCollectionJsonLd(
  col: EditorialCollection,
  movies: MovieDTO[]
): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const colUrl = `${siteUrl}/koleksiyonlar/${col.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": colUrl,
    url: colUrl,
    name: col.title,
    description: col.description,
    inLanguage: "tr-TR",
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: movies.length,
      itemListElement: movies.map((m, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        url: `${siteUrl}/film/${m.id}`,
        name: m.title,
      })),
    },
  };
}
