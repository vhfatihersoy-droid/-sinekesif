import { getApiSetting } from "@/lib/services/settings";

export interface OmdbScores {
  imdbRating: number | null;
  imdbVotes: number | null;
  metacriticScore: number | null;
}

export async function hasOmdbKey(): Promise<boolean> {
  const key = await getApiSetting("OMDB_API_KEY");
  return key.length > 3;
}

/**
 * OMDb API üzerinden gerçek IMDb puanı, oy sayısı ve Metacritic skorunu çeker.
 */
export async function fetchOmdbScores(
  imdbId: string,
  explicitKey?: string
): Promise<OmdbScores | null> {
  const apiKey = (explicitKey ?? (await getApiSetting("OMDB_API_KEY"))).trim();
  if (apiKey.length <= 3 || !imdbId) return null;

  try {
    const url = new URL("https://www.omdbapi.com/");
    url.searchParams.set("apikey", apiKey);
    url.searchParams.set("i", imdbId);

    const res = await fetch(url.toString(), {
      next: { revalidate: 86400 }, // 24 saat önbellek
    });
    if (!res.ok) return null;

    const data = (await res.json()) as {
      Response?: string;
      imdbRating?: string;
      imdbVotes?: string;
      Metascore?: string;
    };

    if (data.Response !== "True") return null;

    const rating =
      data.imdbRating && data.imdbRating !== "N/A"
        ? parseFloat(data.imdbRating)
        : null;
    const votes =
      data.imdbVotes && data.imdbVotes !== "N/A"
        ? parseInt(data.imdbVotes.replace(/,/g, ""), 10)
        : null;
    const meta =
      data.Metascore && data.Metascore !== "N/A"
        ? parseInt(data.Metascore, 10)
        : null;

    return {
      imdbRating: Number.isFinite(rating) ? rating : null,
      imdbVotes: Number.isFinite(votes) ? votes : null,
      metacriticScore: Number.isFinite(meta) ? meta : null,
    };
  } catch {
    return null;
  }
}

export async function testOmdbConnection(explicitKey?: string): Promise<boolean> {
  const scores = await fetchOmdbScores("tt0816692", explicitKey);
  return Boolean(scores && scores.imdbRating);
}
