import { prisma } from "../src/lib/db";
import { safeJsonParse } from "../src/lib/utils";
import type { TrailerItem } from "../src/types/movie";

/**
 * İngilizce Wikipedia özeti kalmış vitrin filmlerinin doğrulanmış Türkçe özetleri.
 */
const TURKISH_OVERVIEWS: Record<string, string> = {
  tt1259528:
    "Los Angeles'ın en seçkin polis birimi ile eyaletin en acımasız banka soyguncuları, Federal Rezerv Bankası'na yönelik imkânsız görünen bir soygun planının ortasında nefes kesen bir kedi-fare oyununa tutuşur.",
  tt1488606:
    "Eski özel kuvvetler askerlerinden oluşan beş arkadaş, Güney Amerika'nın tehlikeli sınır üçgeninde acımasız bir uyuşturucu baronunun servetini ele geçirmek için bir araya gelir; ancak sadakatleri ağır bir sınavdan geçer.",
  tt1618434:
    "New Yorklu bir polis memuru ve eşi, uzun zamandır bekledikleri Avrupa tatilinde yaşlı bir milyarderin yatına davet edilir. Milyarder gizemli biçimde öldürülünce çift kendisini baş şüpheli olarak bir cinayet gizeminin ortasında bulur.",
  tt1700841:
    "Süpermarket raflarında seçilmeyi bekleyen yiyecekler, mağazadan çıktıklarında kendilerini bekleyen korkunç gerçeği keşfedince hayatta kalmak için çılgın ve hiciv dolu bir maceraya atılır.",
  tt2704998:
    "Her hafta oyun gecesi düzenleyen bir grup arkadaşın buluşması, içlerinden birinin gizemli kaçırılma oyunu hazırlamasıyla gerçek suçluların karıştığı kaotik ve kahkaha dolu bir geceye dönüşür.",
  tt2854926:
    "Çocukluklarından beri otuz yıldır her mayıs ayında aralıksız yakalamaca oynayan beş arkadaş, grubun hiç ebelenmemiş üyesini düğün gününde yakalamak için ülke çapında çılgın bir kovalamaca başlatır.",
  tt3774114:
    "NSA çalışanı Edward Snowden, ABD istihbarat kurumlarının dünya genelinde yürüttüğü gizli ve yasa dışı kitlesel gözetleme programlarını ifşa etme kararı alarak tüm hayatını riske atar.",
  tt4172430:
    "2012 yılında Libya'nın Bingazi kentindeki Amerikan yerleşkesine düzenlenen saldırı sırasında, altı kişilik güvenlik ekibi imkânsız koşullara rağmen içeridekileri korumak için 13 saat boyunca direnir.",
  tt4276820:
    "Hırslı pazarlamacı Ray Kroc, 1950'lerde Kaliforniya'da yenilikçi bir hamburger restoranı işleten McDonald kardeşlerle tanışır ve onların sistemini dünya çapında bir fast-food imparatorluğuna dönüştürürken kontrolü ele geçirir.",
  tt4698684:
    "Yeni Zelanda kırsalında asi bir çocuk olan Ricky ile huysuz koruyucu amcası Hec, talihsiz bir olayın ardından vahşi doğaya kaçınca tüm ülkenin peşine düştüğü sıcak ve mizah dolu bir hayatta kalma yolculuğu başlar.",
  tt4846232:
    "Ters giden bir banka soygununun ardından zihinsel engelli kardeşi tutuklanınca, Connie kardeşini kefaletle çıkarabilmek için New York'un karanlık sokaklarında zamana karşı soluksuz bir gece geçirir.",
  tt5439796:
    "Şanssızlıkla boğuşan Logan kardeşler, yılın en büyük NASCAR yarışı sırasında pistin yeraltı nakit hattını soymak için hapisteki bir patlayıcı uzmanıyla akıl dolu ve komik bir plan kurar.",
  tt6628394:
    "1969 yılında Kaliforniya ile Nevada sınırındaki gizemli El Royale Oteli'nde yolları kesişen ve her birinin karanlık sırları olan yedi yabancı, yağmurlu bir gecede kefaret ve hayatta kalma mücadelesi verir.",
  tt7040874:
    "Küçük bir kasabada vlog çeken anne Stephanie, gizemli ve şık en yakın arkadaşı Emily'nin aniden ortadan kaybolmasının ardından gerçeği araştırdıkça şok edici sırlar ve ihanetlerle karşılaşır.",
  tt8079248:
    "Küresel bir elektrik kesintisinin ardından uyanan başarısız müzisyen Jack, dünyada The Beatles grubunu hatırlayan tek kişi olduğunu fark eder ve onların şarkılarını seslendirerek bir anda şöhrete kavuşur.",
  tt10374610:
    "Stephen King'in romanından uyarlanan bu distopik gerilimde, totaliter bir rejim altında her yıl düzenlenen acımasız yürüyüş yarışmasına katılan gençler, yalnızca tek bir kişinin hayatta kalabileceği ölümcül bir sınavdan geçer.",
  tt10698680:
    "Kolar Altın Madenleri'nin kontrolünü ele geçiren Rocky, halk için bir umuda dönüşürken hem acımasız yeni düşmanlarla hem de kendisini durdurmak isteyen devlet güçleriyle büyük bir hesaplaşmaya girer.",
  tt10811166:
    "1990 yılında Keşmir'de yaşanan trajik olayların gölgesinde, üniversite öğrencisi Krishna ailesinin geçmişine dair saklanan acı gerçekleri ortaya çıkarmak için sarsıcı bir arayışa çıkar.",
  tt12844910:
    "Sürgündeki Hint gizli ajanı Pathaan, ülkeye yönelik ölümcül bir biyolojik saldırı planlayan eski bir istihbaratçı liderliğindeki paralı asker örgütünü durdurmak için küresel bir aksiyon görevine atılır.",
  tt13654226:
    "Gizemli ve derin bir uçurumun iki yakasındaki gözetleme kulelerine atanan iki keskin nişancı, uzaktan kurdukları bağın ardından uçurumun dibinde saklanan karanlık tehditle yüzleşmek zorunda kalır.",
  tt15097216:
    "Haksız yere gözaltına alınıp kaybolan bir kabile üyesinin hamile eşi Sengeni, gerçeği ve adaleti ortaya çıkarmak için dürüst ve cesur avukat Chandru ile birlikte hukuk mücadelesine girişir.",
  tt17351924:
    "Oxford Üniversitesi'nde dışlanan öğrenci Oliver, karizmatik ve aristokrat sınıf arkadaşı Felix'in davetiyle onun görkemli Saltburn malikânesinde geçirdiği yaz boyunca takıntı ve manipülasyon dolu bir oyunun içine çekilir.",
  tt23289160:
    "İkinci Dünya Savaşı'nın hemen ardından yıkıma uğramış Japonya, denizden yükselen dev canavar Godzilla'nın tehdidiyle karşı karşıya kalınca travmalarıyla boğuşan eski bir pilot ve siviller imkânsız bir savunma başlatır.",
  tt27543632:
    "Geçmişinden kaçarak yeni bir başlangıç arayan Millie, varlıklı Winchester ailesinin evinde yatılı hizmetçi olarak işe başlar; ancak evin kapalı kapıları ardındaki tehlikeli sırlar kısa sürede ortaya çıkar.",
  tt32642706:
    "Miami'de görev yapan bir polis ekibi, terk edilmiş bir gizli evde milyonlarca dolar nakit para bulunca ekip içindeki güven hızla parçalanır ve dış güçlerin de devreye girmesiyle gece ölümcül bir hesaplaşmaya döner.",
};

/**
 * Vitrin filmlerinin doğrulanmış Türkçe vizyon / yayın başlıkları (imdbId bazlı).
 * Orijinal adlar `originalTitle` alanında arama için korunur.
 */
const TURKISH_TITLES: Record<string, string> = {
  // İngilizce özetli / Wikipedia (film) ekli ve İngilizce kalmış başlıklar
  tt1488606: "Üçlü Sınır",
  tt1618434: "Cinayet Gizemi",
  tt4172430: "13 Saat: Bingazi'nin Gizli Askerleri",
  tt4276820: "Kurucu",
  tt4698684: "Vahşi İnsanların Peşinde",
  tt10374610: "Uzun Yürüyüş",
  tt10811166: "Keşmir Dosyası",
  tt13654226: "Uçurum",
  tt23289160: "Godzilla Eksi Bir",
  tt27543632: "Hizmetçi",
  tt32642706: "Soygun Gecesi",
  tt0870154: "Orman Gezisi",
  tt4776998: "Söz",
  tt5519340: "Parlak",
  tt6208148: "Pamuk Prenses",
  tt7395114: "Her Zaman Şeytan",
  tt8009428: "Hustle: Büyük Fırsat",
  tt15791034: "Barbar",
  tt16426418: "Rekabet",
  tt27534307: "Sakın Ses Çıkarma",
  tt28015403: "Sapkın",
  // Özeti Türkçe olup başlığı İngilizce kalanlar
  tt1179933: "Cloverfield Yolu No: 10",
  tt2283362: "Jumanji: Vahşi Orman",
  tt2660888: "Star Trek Sonsuzluk",
  tt3385516: "X-Men: Kıyamet",
  tt6412452: "Buster Scruggs'ın Baladı",
  tt7097896: "Venom: Zehirli Öfke 2",
  tt7144666: "Siyah Telefon",
  tt7975244: "Jumanji: Yeni Seviye",
  tt7984734: "Deniz Feneri",
  tt9376612: "Shang-Chi ve On Halka Efsanesi",
  tt9411972: "Bataklık Kızı",
  tt9419884: "Doktor Strange: Çoklu Evren Çılgınlığında",
  tt9620288: "Kral Richard: Yükselen Şampiyonlar",
  tt10545296: "Açlık Oyunları: Kuşların ve Yılanların Şarkısı",
  tt10648342: "Thor: Aşk ve Gök Gürültüsü",
  tt10731256: "Dert Etme Sevgilim",
  tt10954984: "Hayır",
  tt11138512: "Kuzeyli",
  tt11214590: "Gucci Ailesi",
  tt11389872: "Maymunlar Cehennemi: Yeni Krallık",
  tt12593682: "Suikast Treni",
  tt13287846: "Napolyon",
  tt13345606: "Kötü Ruh: Uyanış",
  tt33764258: "Odysseia",
  // Diğer yaygın İngilizce başlıkların Türkçe vizyon adları
  tt1302006: "İrlandalı",
  tt8367814: "Beyefendiler",
  tt1070874: "Şikago Yedilisi'nin Yargılanması",
  tt2582782: "İki Eli Kanda",
  tt6499752: "Yükseltme",
  tt23561236: "Amerikan Kurgusu",
  tt5462602: "Büyük Hastalık",
  tt5727208: "Değerli Taşlar",
  tt4209788: "Molly'nin Oyunu",
  tt5776858: "Hayalet İplik",
  tt1825683: "Kara Panter",
  tt7984766: "Kral",
  tt5971474: "Küçük Deniz Kızı",
  tt6266538: "Yardımcı",
  tt6294822: "The Post: Gizli Belgeler",
  tt9764362: "Menü",
  tt11866324: "Av",
  tt11291274: "Yetenekli Bay Cage",
  tt7959026: "Kaçakçı",
  tt21823606: "Gerçek Bir Acı",
  tt14966898: "Şeytanla Gece Yarısı",
  tt3104988: "Çılgın Zengin Asyalılar",
  tt10293406: "Köpeğin Pençesi",
  tt5177120: "Centilmence Olmayan Savaş Bakanlığı",
  tt4154664: "Kaptan Marvel",
  tt2463208: "Adam Projesi",
  tt1136617: "Katil",
  tt9114286: "Kara Panter: Yaşasın Wakanda",
  tt1560220: "Zombieland: İki Kat Atış",
  tt1649418: "Gri Adam",
  tt21382296: "Kabin Bagajı",
  tt9893250: "Çok Önemsiyorum",
  tt7991608: "Kırmızı Bülten",
  tt1489889: "Merkezi İstihbarat",
  tt13433802: "Sessiz Bir Yer: Birinci Gün",
  tt6565702: "X-Men: Kara Anka",
  tt10676048: "Marvels",
  tt18412256: "Yaratık: Romulus",
  tt5034838: "Godzilla vs. Kong",
  tt3741834: "Aslan",
  tt10698680: "K.G.F: Bölüm 2",
  tt23849204: "12. Sınıfta Kalanlar",
  tt15097216: "Jai Bhim: Adalet Mücadelesi",
  tt1023289160: "Godzilla Eksi Bir",
};

const ENGLISH_OVERVIEW_REGEX =
  /\b(is a \d{4}|was a \d{4}|is an \d{4}|directed by|written by|produced by|starring|film about|follows the|based on the|released in|stars |who is |in which )\b/i;

function cleanWikipediaTitle(title: string): string {
  return title.replace(/\s*\((?:[^)]*film[^)]*|dizi)\)\s*$/i, "").trim();
}

function buildFallbackTurkishOverview(movie: {
  releaseYear: number;
  genresJson: string;
  director: string;
  imdbRating: number;
  imdbVotes: number;
}): string {
  const genres = safeJsonParse<string[]>(movie.genresJson, ["Dram"]);
  const genreText = genres.join(", ").toLocaleLowerCase("tr-TR");
  const directorPart =
    movie.director &&
    movie.director !== "IMDb Kayıtlı" &&
    movie.director !== "Bilinmiyor"
      ? `${movie.director} yönetmenliğindeki `
      : "";
  const ratingPart =
    movie.imdbVotes > 0 && movie.imdbRating > 0
      ? ` IMDb'de ${movie.imdbVotes.toLocaleString("tr-TR")} kullanıcının oyuyla ${movie.imdbRating.toFixed(1)}/10 puan almıştır.`
      : "";

  return `${directorPart}${movie.releaseYear} yapımı ${genreText} filmi.${ratingPart}`;
}

async function main() {
  const rows = await prisma.movieCache.findMany({
    select: {
      id: true,
      imdbId: true,
      title: true,
      originalTitle: true,
      overview: true,
      releaseYear: true,
      genresJson: true,
      director: true,
      imdbRating: true,
      imdbVotes: true,
      trailersJson: true,
      dataSource: true,
    },
  });

  let titlesUpdated = 0;
  let overviewsUpdated = 0;
  let trailersUpdated = 0;
  let totalRowsUpdated = 0;

  for (const row of rows) {
    const updateData: {
      title?: string;
      overview?: string;
      trailersJson?: string;
    } = {};

    // 1. Başlık temizliği ve Türkçeleştirme
    let nextTitle = cleanWikipediaTitle(row.title);
    if (row.imdbId && TURKISH_TITLES[row.imdbId] && row.dataSource !== "CURATED") {
      nextTitle = TURKISH_TITLES[row.imdbId];
    }
    if (nextTitle !== row.title) {
      updateData.title = nextTitle;
      titlesUpdated++;
    }

    // 2. İngilizce özetleri Türkçeleştir
    if (row.imdbId && TURKISH_OVERVIEWS[row.imdbId]) {
      const trOv = TURKISH_OVERVIEWS[row.imdbId];
      if (row.overview !== trOv) {
        updateData.overview = trOv;
        overviewsUpdated++;
      }
    } else if (ENGLISH_OVERVIEW_REGEX.test(row.overview)) {
      updateData.overview = buildFallbackTurkishOverview(row);
      overviewsUpdated++;
    }

    // 3. Fragman tip & isimlerini Türkçeleştir ("Teaser" -> "Ön Tanıtım")
    const trailers = safeJsonParse<TrailerItem[]>(row.trailersJson, []);
    let trailerChanged = false;
    const normalizedTrailers = trailers.map((t) => {
      let nextType = t.type;
      let nextName = t.name;
      if (nextType === "Teaser") {
        nextType = "Ön Tanıtım";
        trailerChanged = true;
      }
      if (/teaser/i.test(nextName)) {
        nextName = nextName.replace(/teaser fragman/i, "Ön Tanıtım Fragmanı").replace(/teaser/i, "Ön Tanıtım");
        trailerChanged = true;
      }
      return { ...t, type: nextType, name: nextName };
    });

    if (trailerChanged) {
      updateData.trailersJson = JSON.stringify(normalizedTrailers);
      trailersUpdated++;
    }

    if (Object.keys(updateData).length > 0) {
      await prisma.movieCache.update({
        where: { id: row.id },
        data: updateData,
      });
      totalRowsUpdated++;
    }
  }

  console.log(
    `Türkçeleştirme tamamlandı! Güncellenen kayıt: ${totalRowsUpdated} (Başlık: ${titlesUpdated}, Özet: ${overviewsUpdated}, Fragman etiketi: ${trailersUpdated})`
  );
}

main()
  .catch((err) => {
    console.error("Türkçeleştirme betiği hatası:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
