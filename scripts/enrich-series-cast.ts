import { prisma } from "../src/lib/db";

const USER_AGENT = "FilmRehberi/1.0 (https://filmrehberi.local; series-cast-enrichment)";

const CURATED_TURKISH_CAST: Record<
  string,
  { cast: { name: string; character: string }[]; providers: string[] }
> = {
  tt7920978: {
    // Şahsiyet
    cast: [
      { name: "Haluk Bilginer", character: "Agâh Beyoğlu" },
      { name: "Cansu Dere", character: "Nevra Elmas" },
      { name: "Metin Akdülger", character: "Ateş Arbay" },
      { name: "Şebnem Bozoklu", character: "Zuhal Beyoğlu" },
      { name: "Hüseyin Avni Danyal", character: "Cemil Havran" },
    ],
    providers: ["BluTV"],
  },
  tt13675832: {
    // Gibi
    cast: [
      { name: "Feyyaz Yiğit", character: "Yılmaz" },
      { name: "Kıvanç Kılınç", character: "İlkkan" },
      { name: "Ahmet Kürşat Öçalan", character: "Ersoy" },
    ],
    providers: ["BluTV"],
  },
  tt1795096: {
    // Behzat Ç.
    cast: [
      { name: "Erdal Beşikçioğlu", character: "Behzat Ç." },
      { name: "Fatih Artman", character: "Harun Sinanoğlu" },
      { name: "İnanç Konukçu", character: "Hayalet" },
      { name: "Berkan Şal", character: "Akbaba" },
      { name: "Nejat İşler", character: "Ercüment Çözer" },
    ],
    providers: ["BluTV"],
  },
  tt1534360: {
    // Ezel
    cast: [
      { name: "Kenan İmirzalıoğlu", character: "Ezel Bayraktar" },
      { name: "Cansu Dere", character: "Eyşan Tezcan" },
      { name: "Tuncel Kurtiz", character: "Ramiz Karaeski" },
      { name: "Yiğit Özşener", character: "Cengiz Atay" },
      { name: "Barış Falay", character: "Ali Kırgız (Kerpeten Ali)" },
    ],
    providers: ["Netflix"],
  },
  tt1831164: {
    // Leyla ile Mecnun
    cast: [
      { name: "Ali Atay", character: "Mecnun Çınar" },
      { name: "Serkan Keskin", character: "İsmail Abi" },
      { name: "Ahmet Mümtaz Taylan", character: "İskender Çınar" },
      { name: "Cengiz Bozkurt", character: "Erdal Bakkal" },
      { name: "Osman Sonant", character: "Yavuz" },
    ],
    providers: ["Netflix"],
  },
  tt13231962: {
    // Bir Başkadır
    cast: [
      { name: "Öykü Karayel", character: "Meryem" },
      { name: "Fatih Artman", character: "Yasin" },
      { name: "Funda Eryiğit", character: "Ruhiye" },
      { name: "Defne Kayalar", character: "Peri" },
      { name: "Settar Tanrıöğen", character: "Ali Sadi Hoca" },
    ],
    providers: ["Netflix"],
  },
  tt6478318: {
    // Masum
    cast: [
      { name: "Haluk Bilginer", character: "Cevdet" },
      { name: "Nur Sürer", character: "Nermin" },
      { name: "Ali Atay", character: "Yusuf" },
      { name: "Okan Yalabık", character: "Tarık" },
      { name: "Serkan Keskin", character: "Taner" },
    ],
    providers: ["BluTV", "Netflix"],
  },
  tt13317582: {
    // Kulüp
    cast: [
      { name: "Gökçe Bahadır", character: "Matilda Aseo" },
      { name: "Barış Arduç", character: "Fıstık İsmet" },
      { name: "Salih Bademci", character: "Selim Songür" },
      { name: "Fırat Tanış", character: "Çelebi" },
      { name: "Asude Kalebek", character: "Raşel" },
    ],
    providers: ["Netflix"],
  },
  tt0421384: {
    // Kurtlar Vadisi
    cast: [
      { name: "Necati Şaşmaz", character: "Polat Alemdar" },
      { name: "Oktay Kaynarca", character: "Süleyman Çakır" },
      { name: "Gürkan Uygun", character: "Memati Baş" },
      { name: "Selçuk Yöntem", character: "Aslan Akbey" },
    ],
    providers: ["Prime Video"],
  },
  tt0421316: {
    // Avrupa Yakası
    cast: [
      { name: "Gülse Birsel", character: "Aslı Sütçüoğlu" },
      { name: "Engin Günaydın", character: "Burhan Altıntop" },
      { name: "Ata Demirer", character: "Volkan Sütçüoğlu" },
      { name: "Gazanfer Özcan", character: "Tahsin Sütçüoğlu" },
      { name: "Binnur Kaya", character: "Şahika Koçarslanlı" },
    ],
    providers: ["Netflix"],
  },
  tt1286677: {
    // Aşk-ı Memnu
    cast: [
      { name: "Beren Saat", character: "Bihter Yöreoğlu" },
      { name: "Kıvanç Tatlıtuğ", character: "Behlül Haznedar" },
      { name: "Selçuk Yöntem", character: "Adnan Ziyagil" },
      { name: "Nebahat Çehre", character: "Firdevs Yöreoğlu" },
    ],
    providers: ["Prime Video"],
  },
  tt27668559: {
    // Prens
    cast: [
      { name: "Giray Altınok", character: "Prens" },
      { name: "Ceyda Düvenci", character: "Kraliçe Sion" },
      { name: "Serdar Orçin", character: "Kalesh" },
      { name: "Derya Pınar Ak", character: "Hasharia" },
    ],
    providers: ["BluTV"],
  },
  tt10075318: {
    // Atiye
    cast: [
      { name: "Beren Saat", character: "Atiye" },
      { name: "Mehmet Günsür", character: "Erhan" },
      { name: "Metin Akdülger", character: "Ozan" },
      { name: "Melisa Şenolsun", character: "Cansu" },
    ],
    providers: ["Netflix"],
  },
  tt7668518: {
    // Hakan: Muhafız
    cast: [
      { name: "Çağatay Ulusoy", character: "Hakan Demir" },
      { name: "Hazar Ergüçlü", character: "Zeynep Erman" },
      { name: "Okan Yalabık", character: "Faysal Erdem" },
      { name: "Ayça Ayşin Turan", character: "Leyla Sancak" },
    ],
    providers: ["Netflix"],
  },
  tt15035688: {
    // Sıcak Kafa
    cast: [
      { name: "Osman Sonant", character: "Murat Siyavuş" },
      { name: "Hazal Subaşı", character: "Şule" },
      { name: "Şevket Çoruh", character: "Anton" },
      { name: "Haluk Bilginer", character: "Haluk" },
    ],
    providers: ["Netflix"],
  },
  tt13317428: {
    // Pera Palas'ta Gece Yarısı
    cast: [
      { name: "Hazal Kaya", character: "Esra" },
      { name: "Selahattin Paşalı", character: "Halit" },
      { name: "Tansu Biçer", character: "Ahmet" },
    ],
    providers: ["Netflix"],
  },
  tt15172692: {
    // Yargı
    cast: [
      { name: "Pınar Deniz", character: "Ceylin Erguvan" },
      { name: "Kaan Urgancıoğlu", character: "Ilgaz Kaya" },
      { name: "Uğur Polat", character: "Yekta Tilmen" },
      { name: "Uğur Aslan", character: "Eren Duman" },
    ],
    providers: ["Prime Video"],
  },
};

function mapProvider(raw?: string | null): string | null {
  if (!raw) return null;
  const l = raw.toLowerCase();
  if (l.includes("netflix")) return "Netflix";
  if (l.includes("amazon") || l.includes("prime")) return "Prime Video";
  if (l.includes("disney") || l.includes("hulu") || l.includes("fx")) return "Disney+";
  if (l.includes("apple")) return "Apple TV+";
  if (l.includes("hbo") || l.includes("max") || l.includes("blutv") || l.includes("showtime")) {
    return "BluTV";
  }
  if (l.includes("mubi")) return "MUBI";
  return null;
}

async function fetchTvMazeCastAndProvider(imdbId: string) {
  try {
    const res = await fetch(
      `https://api.tvmaze.com/lookup/shows?imdb=${encodeURIComponent(imdbId)}`,
      { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(6000) }
    );
    if (!res.ok) return null;
    const show = (await res.json()) as {
      id?: number;
      webChannel?: { name?: string };
      network?: { name?: string };
      image?: { medium?: string; original?: string };
    };
    if (!show.id) return null;

    const provider = mapProvider(show.webChannel?.name || show.network?.name);
    const castRes = await fetch(`https://api.tvmaze.com/shows/${show.id}/cast`, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(6000),
    });
    const cast: { name: string; character: string }[] = [];
    if (castRes.ok) {
      const arr = (await castRes.json()) as {
        person?: { name?: string };
        character?: { name?: string };
      }[];
      const seen = new Set<string>();
      for (const item of arr) {
        const name = item.person?.name?.trim();
        if (!name || seen.has(name)) continue;
        seen.add(name);
        cast.push({
          name,
          character: item.character?.name?.trim() || "Başrol",
        });
        if (cast.length >= 6) break;
      }
    }

    return {
      cast,
      provider,
      posterUrl: show.image?.medium || show.image?.original || undefined,
    };
  } catch {
    return null;
  }
}

async function main() {
  const t0 = Date.now();
  // 1. Önce garantili Türk dizilerinin kadro ve platformlarını güncelle
  let turkishUpdated = 0;
  for (const [imdbId, info] of Object.entries(CURATED_TURKISH_CAST)) {
    const row = await prisma.movieCache.findUnique({ where: { imdbId } });
    if (!row) continue;
    await prisma.movieCache.update({
      where: { id: row.id },
      data: {
        castJson: JSON.stringify(info.cast),
        providersJson: JSON.stringify(info.providers),
      },
    });
    turkishUpdated++;
  }
  console.log(`[enrich-series-cast] ${turkishUpdated} Türk dizisinin kadro/platformu güncellendi.`);

  // 2. En popüler 420 diziyi TVMaze cast & platform bilgisiyle zenginleştir
  const targets = await prisma.movieCache.findMany({
    where: {
      mediaType: { in: ["SERIES", "MINI_SERIES"] },
      imdbId: { not: null },
      castJson: "[]",
    },
    orderBy: [{ popularity: "desc" }, { imdbVotes: "desc" }],
    take: 420,
    select: { id: true, imdbId: true, providersJson: true, posterUrl: true },
  });

  console.log(`[enrich-series-cast] ${targets.length} popüler dizi TVMaze ile zenginleştiriliyor...`);
  let idx = 0;
  let enriched = 0;

  async function worker() {
    while (idx < targets.length) {
      const i = idx++;
      const row = targets[i];
      if (!row.imdbId) continue;
      const info = await fetchTvMazeCastAndProvider(row.imdbId);
      if (!info) continue;

      let providers: string[] = [];
      try {
        providers = JSON.parse(row.providersJson);
      } catch {
        providers = [];
      }
      if (info.provider && !providers.includes(info.provider)) {
        providers.push(info.provider);
      }

      if (info.cast.length > 0 || providers.length > 0) {
        await prisma.movieCache.update({
          where: { id: row.id },
          data: {
            ...(info.cast.length > 0 ? { castJson: JSON.stringify(info.cast) } : {}),
            ...(providers.length > 0 ? { providersJson: JSON.stringify(providers) } : {}),
            ...(!row.posterUrl && info.posterUrl
              ? { posterUrl: info.posterUrl, backdropUrl: info.posterUrl, dataSource: "ENRICHED" }
              : {}),
          },
        });
        enriched++;
      }

      if (i > 0 && i % 80 === 0) {
        console.log(`[enrich-series-cast] İlerleme: ${i}/${targets.length} (zenginleştirilen: ${enriched})`);
      }
    }
  }

  await Promise.all(Array.from({ length: 5 }, () => worker()));
  const sec = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`[enrich-series-cast] TAMAMLANDI: ${enriched} dizi kadro/platform kazandı (${sec} sn).`);
  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
