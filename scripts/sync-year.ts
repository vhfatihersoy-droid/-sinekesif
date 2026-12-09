import { syncOfficialImdbDataset } from "../src/lib/services/imdb-sync";
import { enrichTopImdbMovies } from "../src/lib/services/wikidata-enrich";
import { prisma } from "../src/lib/db";

async function main() {
  const year = parseInt(process.argv[2] ?? "2026", 10) || 2026;
  const minVotes = parseInt(process.argv[3] ?? "1", 10) || 1;
  const enrichLimit = parseInt(process.argv[4] ?? "500", 10) || 500;
  const enrichMinVotes = parseInt(process.argv[5] ?? "500", 10) || 500;

  console.log(
    `[1/2] ${year} yılının tüm IMDb filmleri çekiliyor (minVotes >= ${minVotes})...`
  );

  const syncRes = await syncOfficialImdbDataset({
    yearFrom: year,
    yearTo: year,
    minVotes,
    source: `YEAR_${year}_FULL_SYNC`,
    skipAutoEnrich: true,
    localRatingsPath: process.env.IMDB_RATINGS_PATH,
    localBasicsPath: process.env.IMDB_BASICS_PATH,
  });

  console.log(
    `IMDb eşitleme tamamlandı (${syncRes.durationSec} sn): taranan=${syncRes.moviesScanned}, yeni=${syncRes.moviesInserted}, güncellenen=${syncRes.moviesUpdated}`
  );

  console.log(
    `[2/2] ${year} yılının en popüler ${enrichLimit} filmi Wikidata + Wikipedia ile zenginleştiriliyor (minVotes >= ${enrichMinVotes})...`
  );

  const enrichRes = await enrichTopImdbMovies({
    limit: enrichLimit,
    minVotes: enrichMinVotes,
    releaseYear: year,
    onProgress: (msg) => console.log(" ", msg),
  });

  console.log(
    `Zenginleştirme tamamlandı (${enrichRes.durationSec} sn): denenen=${enrichRes.attempted}, zenginleşen=${enrichRes.enriched}, afişli=${enrichRes.withPoster}, fragmanlı=${enrichRes.withTrailer}`
  );

  const [totalYear, visibleYear] = await Promise.all([
    prisma.movieCache.count({ where: { releaseYear: year } }),
    prisma.movieCache.count({
      where: {
        releaseYear: year,
        posterUrl: { not: "" },
        dataSource: { in: ["CURATED", "ENRICHED", "TMDB"] },
      },
    }),
  ]);

  console.log(
    `Özet (${year}): Veritabanında toplam ${totalYear.toLocaleString("tr-TR")} film | Vitrinde afişli ${visibleYear.toLocaleString("tr-TR")} film.`
  );
}

main()
  .catch((err) => {
    console.error("Yıl senkronizasyonu başarısız:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
