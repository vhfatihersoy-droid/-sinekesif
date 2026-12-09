import { syncOfficialImdbDataset } from "../src/lib/services/imdb-sync";

async function main() {
  const yearFrom = parseInt(process.argv[2] ?? "2016", 10) || 2016;
  const yearTo = parseInt(process.argv[3] ?? "2026", 10) || 2026;
  const minVotes = parseInt(process.argv[4] ?? "1000", 10) || 1000;

  console.log(
    `IMDb resmi veri seti (datasets.imdbws.com) eşitleniyor: ${yearFrom}-${yearTo}, minVotes >= ${minVotes}...`
  );

  const result = await syncOfficialImdbDataset({
    yearFrom,
    yearTo,
    minVotes,
    source: "CLI_SCRIPT",
  });

  console.log(
    `Tamamlandı (${result.durationSec} sn)! Taranan film: ${result.moviesScanned}, Yeni eklenen: ${result.moviesInserted}, Güncellenen: ${result.moviesUpdated}`
  );
}

main().catch((err) => {
  console.error("IMDb senkronizasyonu başarısız:", err);
  process.exit(1);
});
