import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { EDITORIAL_COLLECTIONS, CINEMA_GUIDES } from "@/lib/collections";
import { getTopDirectorsForSitemap } from "@/lib/services/person-service";
import { getSiteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: `${siteUrl}/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${siteUrl}/diziler`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.95,
    },
    {
      url: `${siteUrl}/ne-izlesem`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/yillar`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${siteUrl}/koleksiyonlar`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${siteUrl}/rehber`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
  ];

  const collectionEntries: MetadataRoute.Sitemap = EDITORIAL_COLLECTIONS.map(
    (col) => ({
      url: `${siteUrl}/koleksiyonlar/${col.slug}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    })
  );

  const guideEntries: MetadataRoute.Sitemap = CINEMA_GUIDES.map((guide) => ({
    url: `${siteUrl}/rehber/${guide.slug}`,
    lastModified: new Date(guide.publishedAt),
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  let movieEntries: MetadataRoute.Sitemap = [];
  let directorEntries: MetadataRoute.Sitemap = [];

  try {
    const [movies, directors] = await Promise.all([
      prisma.movieCache.findMany({
        where: {
          posterUrl: { not: "" },
          dataSource: { in: ["CURATED", "ENRICHED", "TMDB"] },
        },
        select: {
          id: true,
          mediaType: true,
          imdbRating: true,
          cachedAt: true,
        },
        orderBy: [{ popularity: "desc" }, { imdbRating: "desc" }],
        take: 8500,
      }),
      getTopDirectorsForSitemap(150),
    ]);

    movieEntries = movies.map((m) => ({
      url: `${siteUrl}${m.mediaType === "MOVIE" ? "/film" : "/dizi"}/${m.id}`,
      lastModified: m.cachedAt,
      changeFrequency: "weekly",
      priority: m.imdbRating >= 8.0 ? 0.8 : 0.65,
    }));

    directorEntries = directors.map((name) => ({
      url: `${siteUrl}/kisi/${encodeURIComponent(name)}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.7,
    }));
  } catch (err) {
    console.warn("[sitemap] Veritabanı sorgusu atlandı:", err);
  }

  return [
    ...staticEntries,
    ...collectionEntries,
    ...guideEntries,
    ...directorEntries,
    ...movieEntries,
  ];
}
