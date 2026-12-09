import { enrichTopImdbMovies } from "../src/lib/services/wikidata-enrich";

async function main() {
  const limit = parseInt(process.argv[2] ?? "400", 10) || 400;
  const minVotes = parseInt(process.argv[3] ?? "10000", 10) || 10000;

  console.log(
    `En popüler ${limit} IMDb filmi Wikidata + Wikipedia ile zenginleştiriliyor (minVotes >= ${minVotes})...`
  );

  const res = await enrichTopImdbMovies({
    limit,
    minVotes,
    onProgress: (msg) => console.log(" ", msg),
  });

  console.log(
    `Tamamlandı (${res.durationSec} sn)! Denenen: ${res.attempted}, Zenginleşen: ${res.enriched}, Afişli: ${res.withPoster}, YouTube Fragmanlı: ${res.withTrailer}`
  );
}

main().catch((err) => {
  console.error("Zenginleştirme hatası:", err);
  process.exit(1);
});
