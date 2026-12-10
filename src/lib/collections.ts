export interface EditorialCollection {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  curatorNote: string;
  accent: string;
  badge: string;
  movieIds: number[];
}

export interface CinemaGuideArticle {
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  readMinutes: number;
  publishedAt: string;
  author: string;
  coverMovieId: number;
  featuredMovieIds: number[];
  sections: {
    heading: string;
    paragraphs: string[];
  }[];
}

export const EDITORIAL_COLLECTIONS: EditorialCollection[] = [
  {
    slug: "zihin-yakan-ters-koseler",
    title: "Zihin Yakan Ters Köşeler",
    subtitle: "Final jeneriği akarken bile üzerine düşüneceğin 10 kurgu harikası",
    description:
      "Katmanlı senaryolar, güvenilmez anlatıcılar ve izleyiciyi son ana kadar ters köşeye yatıran sinema tarihinin en akıllı gerilim ve bilim kurgu filmleri.",
    curatorNote:
      "Bu listedeki filmleri izlerken ilk 15 dakikadaki küçük detaylara özellikle dikkat et — çoğu finaldeki büyük kırılmanın ipucunu baştan fısıldıyor.",
    accent: "from-violet-600/30 via-fuchsia-950/30 to-[#121218]",
    badge: "Küratör Seçkisi",
    movieIds: [27205, 11324, 496243, 550, 411088, 37165, 603, 915935, 329865, 577922],
  },
  {
    slug: "2024-2026-en-cok-konusulanlar",
    title: "2024–2026'nın En Çok Konuşulanları",
    subtitle: "Son yıllara damga vuran gişe devleri ve festival favorileri",
    description:
      "Arrakis çöllerinden Vatikan'ın kapalı kapılarına, vahşi adadaki bir robottan Formula 1 pistlerine kadar son dönemin en çok tartışılan sinema olayları.",
    curatorNote:
      "Modern sinemanın farklı türlerde ne kadar cesur ve görsel açıdan iddialı hale geldiğini tek bir listede görmek isteyenler için ideal vitrin.",
    accent: "from-rose-600/30 via-amber-950/30 to-[#121218]",
    badge: "Güncel Vitrin",
    movieIds: [693134, 1184918, 1233413, 933260, 1064213, 974576, 911430, 786892, 687163, 1022789],
  },
  {
    slug: "turk-sinemasi-odullu-secki",
    title: "Türk Sinemasının Ödüllü Seçkisi",
    subtitle: "Cannes'dan uluslararası festivallere iz bırakan yerli başyapıtlar",
    description:
      "Anadolu'nun sessiz taşrasından insan ruhunun en derin çatışmalarına uzanan, güçlü diyalogları ve sinematografisiyle dünyada yankı uyandıran Türk filmleri.",
    curatorNote:
      "Özellikle uzun kış akşamlarında, sakin bir atmosferde tek başına izlendiğinde her sahnesi edebiyat eseri tadı veriyor.",
    accent: "from-emerald-600/30 via-teal-950/30 to-[#121218]",
    badge: "Yerli Sinema",
    movieIds: [263051, 521029, 761282, 845659, 468224, 637920],
  },
  {
    slug: "gorsel-solen-bilim-kurgu",
    title: "Görsel Şölen: Bilim Kurgu & Epik Dünyalar",
    subtitle: "Büyük ekranda ve yüksek sesle izlenmesi gereken evrenler",
    description:
      "Kara delikler, neon cyberpunk metropoller, çöl gezegenleri ve çoklu evrenler — sinemanın teknik sınırlarını zorlayan başyapıtlar.",
    curatorNote:
      "Ses sistemini veya iyi bir kulaklığı tak; Hans Zimmer ve Denis Villeneuve atmosferi bu seçkide zirveye çıkıyor.",
    accent: "from-sky-600/30 via-indigo-950/30 to-[#121218]",
    badge: "Sinematik Deneyim",
    movieIds: [157336, 693134, 438631, 335984, 329865, 569094, 603, 19995, 545611, 687163],
  },
  {
    slug: "gece-yarisi-gerilim-ve-korku",
    title: "Gece Yarısı Gerilim & Korku",
    subtitle: "Işıkları kapatıp izlemeye cesaret edenlere yüksek tansiyon",
    description:
      "Ucuz korku klişeleri yerine atmosfer, psikolojik gerilim ve unutulmaz sosyal alt metinlerle tüyleri diken diken eden modern klasikler.",
    curatorNote:
      "Her biri yalnızca korkutmakla kalmayıp toplumsal ya da psikolojik bir meseleyi ustalıkla işleyen seçkin yapımlar.",
    accent: "from-red-700/35 via-zinc-950 to-[#121218]",
    badge: "Yüksek Tansiyon",
    movieIds: [807, 419430, 493922, 447332, 933260, 1233413, 11324, 475557],
  },
  {
    slug: "ailece-ve-mod-yukseltenler",
    title: "Mod Yükselten & Ailece İzlenecekler",
    subtitle: "Kalbe dokunan, gülümseten ve her yaştan izleyiciyi birleştiren seçki",
    description:
      "Pixar ve Ghibli'nin büyülü animasyonlarından sıcacık dostluk hikayelerine, günün yorgunluğunu unutturan en yüksek puanlı iyi hissettiren filmler.",
    curatorNote:
      "Hem çocukların hem yetişkinlerin farklı katmanlarda keyif alabileceği, bittiğinde yüzünde tebessüm bırakan filmler.",
    accent: "from-amber-500/30 via-orange-950/30 to-[#121218]",
    badge: "İyi Hissettiren",
    movieIds: [354912, 508442, 1184918, 508965, 129, 10681, 490132, 840430, 120467, 269149],
  },
  {
    slug: "oscar-ve-cannes-zaferleri",
    title: "Oscar & Cannes Zaferleri",
    subtitle: "Sinema tarihine altın harflerle kazınan ödüllü yapımlar",
    description:
      "En İyi Film Oscar'ı veya Cannes Altın Palmiye kazanarak hem eleştirmenlerden hem izleyicilerden tam not almış başyapıtlar.",
    curatorNote:
      "Sinema kültürüne sağlam bir temel atmak isteyen herkesin mutlaka izleme listesinde olması gereken ödüllü seçki.",
    accent: "from-yellow-500/30 via-amber-950/30 to-[#121218]",
    badge: "Ödüllü Filmler",
    movieIds: [496243, 872585, 545611, 263051, 915935, 1064213, 776503, 490132, 792307, 19995],
  },
  {
    slug: "iki-saat-alti-tek-solukta",
    title: "2 Saat Altı Tek Solukta Filmler",
    subtitle: "Vaktin kısıtlıysa ama kaliteden ödün vermek istemiyorsan",
    description:
      "Gereksiz tek bir sahnesi bile olmayan, 90–115 dakika aralığında maksimum etki bırakan sıkı tempolu ve yüksek IMDb puanlı yapımlar.",
    curatorNote:
      "Hafta içi iş veya okul sonrası 'hem kısa olsun hem de başyapıt olsun' dediğin akşamlar için kurtarıcı liste.",
    accent: "from-cyan-600/30 via-slate-950 to-[#121218]",
    badge: "Hızlı Seçim",
    movieIds: [244786, 37165, 600354, 508442, 1184918, 411088, 666277, 965150, 447332, 615457],
  },
];

export const CINEMA_GUIDES: CinemaGuideArticle[] = [
  {
    slug: "christopher-nolan-sinemasinda-zaman-algisi",
    title: "Christopher Nolan Sinemasında Zaman Algısı: Başlangıç'tan Oppenheimer'a",
    subtitle:
      "Doğrusal anlatıyı yıkan kurgu teknikleri, görelilik ve hafıza labirentleri üzerine bir sinema rehberi.",
    category: "Yönetmen Dosyası",
    readMinutes: 5,
    publishedAt: "2026-12-01",
    author: "SinefilElif",
    coverMovieId: 157336,
    featuredMovieIds: [157336, 27205, 872585, 374720, 577922, 155],
    sections: [
      {
        heading: "Zaman Bir Arka Plan Değil, Başrol Oyuncusu",
        paragraphs: [
          "Christopher Nolan'ın filmografisine baktığımızda zamanın yalnızca olayların aktığı bir çizgi değil, doğrudan karakterlerin duygusal çatışmasını şekillendiren bir mekanizma olduğunu görürüz. Başlangıç (Inception) filminde rüya katmanları derinleştikçe saniyelerin yıllara dönüşmesi, izleyiciyi aynı anda dört farklı zaman akışının gerilimine kilitler.",
          "Yıldızlararası (Interstellar) ise bu yaklaşımı teorik fizikle birleştirerek sinema tarihinin en sarsıcı sahnelerinden birini yaratır: Miller gezegeninde geçirilen birkaç saatin Dünya'da 23 yıla mal olması, zamanı soyut bir bilim kurgu kavramından çıkıp doğrudan bir babanın pişmanlığına dönüştürür.",
        ],
      },
      {
        heading: "Dunkirk, Tenet ve Oppenheimer'da Paralel Kurgu",
        paragraphs: [
          "Dunkirk'te kara (bir hafta), deniz (bir gün) ve hava (bir saat) hikayelerinin tek bir final anında kesişmesi Nolan'ın montaj dehasını özetler. Tenet bu deneyi tersine akan entropi fikriyle uç noktaya taşırken, Oppenheimer renkli (öznel) ve siyah-beyaz (nesnel) iki zaman çizgisini çarpıştırarak tarihi bir biyografiyi nefes kesen bir gerilime çevirir.",
          "Nolan maratonu yapmak istiyorsan kronolojik sırayla değil; önce Başlangıç, ardından Yıldızlararası ve finalde Oppenheimer şeklinde ilerlemek yönetmenin sinemasal evrimini hissetmek için harika bir rota sunar.",
        ],
      },
    ],
  },
  {
    slug: "modern-kore-sinemasi-ve-sinif-catismasi",
    title: "Modern Kore Sinemasının Yükselişi: Parazit ve Türlerin Kırılması",
    subtitle:
      "Kara mizah, aile dramı ve psikolojik gerilimi aynı potada eriten Güney Kore anlatısının sırrı.",
    category: "Sinema Analizi",
    readMinutes: 4,
    publishedAt: "2026-11-24",
    author: "KeremK",
    coverMovieId: 496243,
    featuredMovieIds: [496243, 696506, 666277, 419430],
    sections: [
      {
        heading: "Merdivenler, Bodrumlar ve Mimari Anlatım",
        paragraphs: [
          "Bong Joon-ho'nun Oscar tarihini değiştiren başyapıtı Parazit, sosyal eşitsizliği uzun nutuklarla değil tamamen görsel geometriyle anlatır. Zengin Park ailesinin gün ışığı alan yüksek evi ile Kim ailesinin yarı bodrum dairesi arasındaki bitmek bilmeyen merdivenler, modern kapitalizmin görünmez duvarlarını somutlaştırır.",
          "Filmin en büyük gücü, ilk yarıda izleyiciyi yüksek tempolu bir soygun komedisine ikna edip, tam ortada kapı zili çaldığında tonu bıçak gibi keserek karanlık bir gerilime dönüştürmesidir.",
        ],
      },
      {
        heading: "Parazit'i Sevenler Ne İzlemeli?",
        paragraphs: [
          "Bong Joon-ho'nun bilim kurgu hicvi Mickey 17, sistem eleştirisini bu kez klon işçiler üzerinden ironik bir dille sürdürüyor. Daha sakin ve duygusal bir Kore diasporası hikayesi arayanlar içinse Başka Bir Hayatta (Past Lives), kimlik ve seçim temalarını zarafetle işliyor.",
        ],
      },
    ],
  },
  {
    slug: "nuri-bilge-ceylan-tasrasinda-insan-dogasi",
    title: "Nuri Bilge Ceylan Taşrasında İnsan Doğası: Kış Uykusu'ndan Kuru Otlar Üstüne",
    subtitle:
      "Uzun planlar, edebi diyaloglar ve aydının kendi vicdanıyla bitmeyen yüzleşmesi.",
    category: "Türk Sineması",
    readMinutes: 5,
    publishedAt: "2026-11-15",
    author: "SinefilElif",
    coverMovieId: 263051,
    featuredMovieIds: [263051, 521029, 761282, 845659],
    sections: [
      {
        heading: "Kar Altında Kalan Konfor Alanları",
        paragraphs: [
          "Altın Palmiye ödüllü Kış Uykusu, Kapadokya'nın büyüleyici ama izole kış manzarası içinde Aydın karakterinin kendi entelektüel kibriyle yüzleşmesini Çehov öykülerini andıran bir sabırla örer. Haluk Bilginer, Melisa Sözen ve Demet Akbağ arasındaki uzun diyalog sahneleri, Türk sinemasında oyunculuğun zirve noktaları arasındadır.",
          "Ahlat Ağacı bu tartışmayı kuşaklar arası bir çatışmaya taşırken, Kuru Otlar Üstüne ise Doğu Anadolu'da görev yapan bir öğretmenin hem taşraya hem kendisine yabancılaşmasını Merve Dizdar'a Cannes'da En İyi Kadın Oyuncu ödülü kazandıran unutulmaz performansla taçlandırır.",
        ],
      },
      {
        heading: "Yeni Nesil Taşra Gerilimi: Kurak Günler",
        paragraphs: [
          "Ceylan'ın dingin psikolojik derinliğinin yanında Emin Alper'in Kurak Günler filmi, küçük bir Anadolu kasabasındaki politik gerilimi yüksek tansiyonlu bir gizem anlatısıyla birleştirerek çağdaş Türk sinemasının ne kadar zengin bir dönemden geçtiğini kanıtlıyor.",
        ],
      },
    ],
  },
  {
    slug: "2020lerin-en-iyi-bilim-kurgu-filmleri",
    title: "2020'lerin En İyi Bilim Kurgu Filmleri: Dune'dan Vahşi Robot'a",
    subtitle:
      "Son yıllarda bilim kurgu türünü yeniden tanımlayan epik, duygusal ve düşündürücü yapımlar.",
    category: "Öneri Listesi",
    readMinutes: 4,
    publishedAt: "2026-12-05",
    author: "KeremK",
    coverMovieId: 693134,
    featuredMovieIds: [693134, 438631, 545611, 1184918, 687163, 569094],
    sections: [
      {
        heading: "Destansı Ölçek ve Samimi Duygu Bir Arada",
        paragraphs: [
          "2020'ler bilim kurgu sineması için hem teknik hem de anlatı açısından altın bir döneme dönüştü. Denis Villeneuve, Dune serisiyle yıllarca 'filme çekilemez' denilen Frank Herbert evrenini hipnotik bir ses ve görüntü şölenine çevirdi.",
          "Öte yandan Her Şey Her Yerde Aynı Anda, çoklu evren fikrini dev bütçeli patlamalar yerine bir anne-kız çatışmasının merkezine koyarak türün ne kadar yaratıcı olabileceğini gösterdi.",
        ],
      },
      {
        heading: "Animasyondan Uzay Macerasına Yeni Klasikler",
        paragraphs: [
          "Vahşi Robot (The Wild Robot) yapay zeka ve doğa ilişkisini gözyaşlarına boğan bir incelikle anlatırken, Örümcek Evrenine Geçiş görsel tasarım kurallarını baştan yazdı. 2026'nın öne çıkan uzay macerası Kurtuluş Projesi (Project Hail Mary) ise bilim kurgunun umut dolu ve zihin açıcı damarını güçlü biçimde yaşatıyor.",
        ],
      },
    ],
  },
  {
    slug: "tek-sezonda-basyapit-mini-diziler",
    title: "Tek Sezonda Başyapıt: Neden Mini Diziler Altın Çağını Yaşıyor?",
    subtitle:
      "Chernobyl'den Kardeşler Takımı'na yarım kalma korkusu olmadan bir hafta sonunda bitirebileceğin başyapıtlar.",
    category: "Dizi Rehberi",
    readMinutes: 5,
    publishedAt: "2026-12-09",
    author: "SinefilElif",
    coverMovieId: 1507366338,
    featuredMovieIds: [1507366338, 1500185906, 1507137906],
    sections: [
      {
        heading: "Gereksiz Uzatma Yok, Her Bölüm Sinema Filmi Kalitesinde",
        paragraphs: [
          "Modern izleyicinin en büyük yorgunluğu, 6-7 sezona yayılıp sonradan yönünü kaybeden veya erken iptal edilen diziler. Mini diziler ise tam aksine ilk dakikasından final sahnesine kadar planlanmış, eksiksiz bir roman gibi ilerliyor.",
          "Chernobyl yalnızca 5 bölümde tarihin en sarsıcı nükleer felaketini sinema tarihinin en gergin dramalarından birine dönüştürürken, Kardeşler Takımı (Band of Brothers) 10 bölümde televizyon tarihinin gelmiş geçmiş en yüksek puanlı yapımlarından biri olmayı başardı.",
        ],
      },
      {
        heading: "Hafta Sonu Maratonu İçin İdeal Tempo",
        paragraphs: [
          "When They See Us gibi gerçek olaylara dayanan 4 bölümlük yapımlar, tek bir hafta sonunda baştan sona tamamlanıp uzun süre akılda kalan bir deneyim sunuyor. FilmRehberi üzerindeki 'Final Yapmış Mini Diziler' filtresiyle yarım kalma derdi olmayan 200'den fazla tamamlanmış mini diziyi tek tıkla keşfedebilirsin.",
        ],
      },
    ],
  },
  {
    slug: "turk-dijital-dizilerinin-yukselisi",
    title: "Türk Dijital Dizilerinin Yükselişi: Şahsiyet'ten Gibi'ye",
    subtitle:
      "Alışılmış televizyon kalıplarını yıkan, uluslararası ödüller toplayan ve kültleşen Türk dizileri rehberi.",
    category: "Dizi Rehberi",
    readMinutes: 5,
    publishedAt: "2026-12-10",
    author: "KeremK",
    coverMovieId: 1507920978,
    featuredMovieIds: [1507920978, 1513675832, 1506478318, 1501795096],
    sections: [
      {
        heading: "Kısa Bölüm Süresi ve Sinematik Anlatım",
        paragraphs: [
          "Dijital platformların yaygınlaşmasıyla birlikte Türk dizi sektörü 140 dakikalık televizyon formatının dışına çıkıp 45-60 dakikalık sıkı senaryolara kavuştu. Haluk Bilginer'e Uluslararası Emmy ödülü kazandıran Şahsiyet ve Berkun Oya imzalı Masum bu dönüşümün en parlak öncüleri oldu.",
        ],
      },
      {
        heading: "Absürt Komediden Ankara Polisiyesine Kült Başarılar",
        paragraphs: [
          "Leyla ile Mecnun'un açtığı absürt mizah geleneğini modern gündelik hayata taşıyan Gibi, her bölümüyle sosyal medyanın diline yerleşen diyaloglar üretti. Behzat Ç., Ezel ve Kulüp gibi güçlü karakter dramalarıyla birleştiğinde Türk dizileri artık dünya çapında yüksek IMDb puanlarıyla yarışıyor.",
        ],
      },
    ],
  },
];

export function getCollectionBySlug(slug: string): EditorialCollection | undefined {
  return EDITORIAL_COLLECTIONS.find((c) => c.slug === slug);
}

export function getGuideBySlug(slug: string): CinemaGuideArticle | undefined {
  return CINEMA_GUIDES.find((g) => g.slug === slug);
}
