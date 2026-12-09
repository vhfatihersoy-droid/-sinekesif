import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/db";
import { safeJsonParse } from "../src/lib/utils";
import type { CastMember } from "../src/types/movie";

/**
 * En popüler vitrin filmleri için kesik Wikipedia özetlerinin yerine
 * sinematik, akıcı ve spoiler içermeyen Türkçe açıklamalar.
 */
const HANDCRAFTED_OVERVIEWS: Record<string, { title?: string; overview: string }> = {
  tt7131622: {
    overview:
      "1969 yılının güneşli Los Angeles'ında kariyerinin dönüm noktasındaki televizyon oyuncusu Rick Dalton ile sadık dublörü Cliff Booth, hızla değişen Hollywood düzeninde ayakta kalmaya çalışır. Quentin Tarantino imzalı film, dönemin sinema kültürüne, müziklerine ve sokak atmosferine unutulmaz bir saygı duruşu sunarken finalde sürprizli bir tansiyon yükselişi yakalıyor.",
  },
  tt3498820: {
    overview:
      "Yenilmezler'in karıştığı büyük çaplı olayların ardından hükümetler süper kahramanları uluslararası bir denetim altına almak ister. Bu karar, Tony Stark ile Steve Rogers'ı derin bir ideolojik ayrılığa sürüklerken kahramanlar iki cepheye bölünür ve geçmişten gelen gizli bir hesaplaşma her şeyi altüst eder.",
  },
  tt1825683: {
    overview:
      "Babasının ölümünün ardından teknoloji harikası gizli Afrika ülkesi Wakanda'nın tahtına geçen T'Challa, halkını ve ülkenin en değerli kaynağı olan vibranyumu korumak zorundadır. Geçmişin sırlarıyla yüzleşen genç kral, Wakanda'nın geleceğini kökten değiştirmek isteyen karizmatik bir rakiple karşı karşıya gelir.",
  },
  tt3501632: {
    overview:
      "Çekici olmadan evrenin öbür ucundaki Sakaar gezegeninde tutsak düşen Thor, gladyatör arenasında eski müttefiki Hulk ile karşılaştıktan sonra Asgard'ı yok etmek isteyen ölüm tanrıçası Hela'yı durdurmak için zamana karşı yarışır. Taika Waititi'nin renkli mizahı ve retro synth atmosferiyle seriye yepyeni bir enerji kazandıran epik bir macera.",
  },
  tt1211837: {
    overview:
      "Dünyaca ünlü ama kibirli beyin cerrahı Stephen Strange, geçirdiği ağır trafik kazasında ellerini kullanma yetisini kaybedince modern tıbbın ötesinde bir çare aramak için Katmandu'ya gider. Burada kadim mistik sanatların ve paralel boyutların kapılarını aralayarak gerçekliğin sınırlarını büken bir yolculuğa çıkar.",
  },
  tt3896198: {
    overview:
      "Galaksinin uyumsuz ama sevimli kahramanları yeni bir görevin ardından gizemli kozmik varlık Ego ile tanışınca Peter Quill'in gerçek kökeni gün yüzüne çıkar. Aile bağları, fedakârlık ve 70'ler-80'ler nostaljik müzikleriyle harmanlanan yüksek enerjili bir uzay macerası.",
  },
  tt2250912: {
    overview:
      "Yenilmezler ile yaşadığı ilk büyük deneyimin ardından Queens'teki lise hayatına dönen genç Peter Parker, Tony Stark'ın gözetiminde kendini kanıtlamaya çalışır. Mahalle kahramanlığı ile gerçek bir süper kahraman olma sorumluluğu arasında sıkışan Peter, uzaylı teknolojisiyle silah üreten Vulture tehdidiyle tek başına yüzleşir.",
  },
  tt2975590: {
    overview:
      "Metropolis'teki yıkımın ardından Superman'in sınırsız gücünü insanlık için büyük bir tehdit olarak gören Gotham'ın karanlık koruyucusu Batman, harekete geçmeye karar verir. İki efsanevi kahraman arasındaki gerilim tırmanırken gölgelerde bekleyen daha büyük bir tehlike tüm dünyayı tehdit eder.",
  },
  tt1386697: {
    overview:
      "Devlet istihbaratı, dünyayı tehdit eden doğaüstü bir krize karşı en tehlikeli süper suçlulardan oluşan gizli bir görev gücü kurar. Kaybedecek hiçbir şeyi olmayan bu aykırı ekip, hem birbirlerine güvenmeyi hem de imkânsız görünen görevden sağ çıkmayı öğrenmek zorundadır.",
  },
  tt3748528: {
    title: "Rogue One: Bir Star Wars Hikâyesi",
    overview:
      "Galaktik İmparatorluk'un gezegenleri yok edebilecek güce sahip Ölüm Yıldızı'nı inşa ettiğini öğrenen isyancılar, silahın gizli planlarını çalmak için umutsuz bir göreve çıkar. Jyn Erso liderliğindeki gözü kara ekip, karanlık ve gerçekçi savaş atmosferiyle Star Wars evreninin en dokunaklı fedakârlık hikâyelerinden birine imza atar.",
  },
  tt5463162: {
    overview:
      "Kişisel bir trajedinin ardından hayata tutunmaya çalışan keskin dilli paralı asker Deadpool, gelecekten gelen sibernetik asker Cable'ın peşine düştüğü genç bir mutantı korumak için kendi aykırı ekibini kurar. Bol aksiyon, dördüncü duvarı yıkan espriler ve beklenmedik duygusal anlarla dolu tempolu bir devam filmi.",
  },
  tt0451279: {
    overview:
      "Dış dünyadan gizlenmiş cennet adası Themyscira'da yenilmez bir savaşçı olarak yetişen Amazon prensesi Diana, adaya düşen bir pilot sayesinde dünyayı kasıp kavuran Birinci Dünya Savaşı'ndan haberdar olur. Savaşı durdurabileceğine inanarak adasını terk eden Diana, insanlığın hem karanlık hem de umut dolu yüzüyle tanışır.",
  },
  tt2527336: {
    overview:
      "İlk Düzen'in acımasız takibi altında köşeye sıkışan Direniş hayatta kalma mücadelesi verirken, Rey gizemli Güç yeteneklerini keşfetmek için sürgündeki Luke Skywalker'ın yanına ulaşır. Beklentileri ters yüz eden hikâye tercihleri ve çarpıcı görsel kompozisyonlarıyla destana cesur bir halka ekler.",
  },
  tt1396484: {
    overview:
      "1980'lerin sonunda küçük Derry kasabasında çocuklar birer birer kaybolmaya başlayınca dışlanmış yedi arkadaş, 27 yılda bir uyanıp en derin korkularının kılığına giren palyaço Pennywise ile yüzleşmek zorunda kalır. Büyüme hikâyesi sıcaklığıyla tüyler ürperten korku atmosferini ustalıkla birleştiren Stephen King uyarlaması.",
  },
  tt1517268: {
    overview:
      "Kusursuz ve pembe Barbie Diyarı'nda her gün aynı neşeyle geçerken varoluşsal sorgulamalar yaşamaya başlayan Barbie, gerçeği bulmak için Ken ile birlikte Gerçek Dünya'ya yolculuk eder. Greta Gerwig'in keskin mizahı, parlak sanat yönetimi ve modern toplumsal taşlamalarıyla unutulmaz bir pop kültür komedisi.",
  },
  tt6320628: {
    overview:
      "Büyük savaşın yorgunluğunu atmak için sınıf arkadaşlarıyla Avrupa gezisine çıkan Peter Parker, süper kahraman kostümünü geride bırakmak ister. Ancak kıtayı tehdit eden gizemli Elementaller ortaya çıkınca Nick Fury ve paralel evrenden geldiğini söyleyen Mysterio ile beklenmedik bir ittifak kurar.",
  },
  tt4154664: {
    overview:
      "1990'lı yıllarda iki uzaylı ırk arasındaki galaktik savaş Dünya'ya sıçradığında, geçmişine dair parçalanmış anılarla boğuşan seçkin savaşçı Vers kendi gerçek kimliğini keşfetmeye başlar. Genç Nick Fury ile omuz omuza vererek hem geçmişindeki sırları hem de kozmik gücünün sınırlarını ortaya çıkarır.",
  },
  tt1630029: {
    overview:
      "Pandora'da ailesiyle huzurlu bir yaşam kuran Jake Sully ve Neytiri, eski düşmanların geri dönmesiyle yuvalarını terk edip okyanus klanı Metkayina'ya sığınmak zorunda kalır. James Cameron'ın nefes kesen su altı görselliğiyle aile bağlarını ve doğayla uyumu merkeze alan görkemli bir bilim kurgu destanı.",
  },
  tt4972582: {
    overview:
      "Bedeninde yirmi üç farklı kişilik barındıran Kevin, üç genç kızı kaçırıp yeraltındaki kapalı bir mekâna hapseder. Kızlar kurtulmanın yolunu ararken Kevin'ın zihninde tüm diğer kişiliklere hükmedecek gizemli ve tehlikeli yirmi dördüncü kişilik uyanmak üzeredir.",
  },
  tt1270797: {
    overview:
      "Hırslı araştırmacı gazeteci Eddie Brock, gizli deneyler yürüten teknoloji devinin izini sürerken uzaylı bir simbiyotla birleşir. Bedenini ve zihnini kontrol etmeye çalışan bu vahşi ama karanlık mizahlı varlıkla yaşamayı öğrenen Eddie, kendini ölümcül bir kovalamacanın içinde bulur.",
  },
  tt33764258: {
    overview:
      "Christopher Nolan'ın Homeros'un ölümsüz destanından uyarladığı bu görkemli yapım, Truva Savaşı'nın ardından yurdu İthaka'ya dönmek için mitolojik canavarlar, fırtınalı denizler ve tanrıların gazabıyla mücadele eden kurnaz kral Odysseus'un yıllar süren destansı yolculuğunu beyazperdeye taşıyor.",
  },
  tt4425200: {
    overview:
      "Emekliliğe çekilmek isteyen efsanevi tetikçi John Wick, geçmişte imzaladığı kan yemini nedeniyle Roma'ya gitmek ve uluslararası suikastçılar loncasının en zorlu görevlerinden birini üstlenmek zorunda kalır. Kusursuz dövüş koreografisi ve neon ışıklarla bezeli yeraltı dünyasıyla aksiyon sinemasının zirvelerinden.",
  },
  tt9419884: {
    overview:
      "Evrenler arası geçiş yapabilen genç America Chavez'i koruyabilmek için Doktor Strange, çoklu evrenin tehlikeli ve akıl almaz gerçekliklerine adım atar. Sam Raimi'nin gotik korku dokunuşlarıyla harmanlanan bu yüksek tempolu fantastik serüven, eski müttefiklerin en büyük tehditlere dönüşebileceğini gösteriyor.",
  },
  tt1477834: {
    overview:
      "Hem kara dünyasına hem de kayıp okyanus krallığı Atlantis'e ait olan Arthur Curry, üvey kardeşinin yüzeye savaş açmasını engellemek için efsanevi üç dişli mızrağın peşine düşer. Görkemli su altı dünyaları ve destansı çatışmalarla dolu renkli bir aksiyon macerası.",
  },
  tt1677720: {
    overview:
      "2045 yılının bunaltıcı dünyasında insanlar sanal evren OASIS'e sığınmaktadır. Evrenin yaratıcısı öldüğünde tüm servetini ve kontrolünü sanal dünyada sakladığı üç anahtarı bulan kişiye bırakacağını açıklayınca genç Wade Watts, 80'ler pop kültürüyle dolu dev bir hazine yarışına katılır.",
  },
  tt2527338: {
    overview:
      "Galaksinin kaderini belirleyecek son hesaplaşma yaklaşırken Rey, Finn ve Poe, karanlık taraftan yükselen kadim bir tehdidi durdurmak için geçmişin sırlarıyla yüzleşir. Skywalker efsanesini görkemli aksiyon sahneleri ve duygusal vedalarla noktalayan epik final.",
  },
  tt12593682: {
    overview:
      "Şanssızlığından bıkmış suikastçı Uğur Böceği, Tokyo'dan Kyoto'ya giden hızlı trendeki gizemli bir çantayı alıp inmekle görevlendirilir. Ancak trende aynı çantanın peşinde olan ve birbirinden eksantrik başka tetikçiler olduğunu fark edince yolculuk durmaksızın süren çılgın bir aksiyon komedisine dönüşür.",
  },
  tt3183660: {
    overview:
      "1926 yılının New York'una büyülü yaratıklarla dolu gizemli bavuluyla gelen büyübilimci Newt Scamander, birkaç yaratığın kaçmasıyla hem büyücü topluluğunu hem de sıradan dünyayı sarsan büyük bir maceranın fitilini ateşler. Büyücülük evrenini yeni bir döneme ve sıcak karakterlere taşıyan fantastik bir keşif.",
  },
  tt11564570: {
    overview:
      "Ünlü dedektif Benoit Blanc, eksantrik teknoloji milyarderi Miles Bron'un Yunanistan'daki özel adasında düzenlediği cinayet gizemi partisine davet edilir. Oyun kısa sürede gerçek bir cinayete dönüştüğünde, adadaki her konuğun sakladığı kurnaz nedenler katman katman açığa çıkar.",
  },
  tt9764362: {
    overview:
      "Genç bir çift, yalnızca seçkin konukların davet edildiği ıssız bir adadaki lüks restoranda dünyaca ünlü şef Slowik'in hazırladığı özel tadım menüsüne katılır. Gece ilerledikçe her tabağın ardında şok edici bir niyet olduğu anlaşılır ve yemek kusursuz kurgulanmış bir psikolojik gerilime dönüşür.",
  },
  tt2283362: {
    overview:
      "Okulda cezaya kalan dört lise öğrencisi, buldukları eski bir video oyununu çalıştırınca kendilerini seçtikleri yetişkin avatarların bedenlerinde tehlikeli Jumanji ormanının içinde bulur. Gerçek dünyaya dönebilmek için zayıf yönlerini aşarak takım olmayı ve oyunu bitirmeyi başarmaları gerekir.",
  },
  tt5095030: {
    overview:
      "Ev hapsindeki Scott Lang, hem iyi bir baba olmaya hem de süper kahramanlık sorumluluklarını dengelemeye çalışırken Hope van Dyne ve Hank Pym'den acil bir görev alır. Kuantum aleminden geçmişin sırlarını kurtarmaya çalışırken duvarlardan geçebilen gizemli bir rakiple komik ve tempolu bir kovalamaca yaşarlar.",
  },
  tt0974015: {
    overview:
      "Dünyayı istila etmeye hazırlanan kozmik bir tehdide karşı Batman ve Wonder Woman, olağanüstü yeteneklere sahip yeni kahramanları tek çatı altında toplamak için harekete geçer. Aquaman, Cyborg ve Flash'ın katılımıyla insanlığın kaderi için birleşen efsanevi bir takım hikâyesi.",
  },
  tt9376612: {
    overview:
      "Geçmişinden kaçarak San Francisco'da sıradan bir hayat kuran Shang-Chi, babasının yönettiği gizemli On Halka örgütüyle yeniden karşı karşıya gelince sakladığı dövüş sanatları ustalığını açığa çıkarmak zorunda kalır. Zarif Uzak Doğu dövüş koreografisi ile mitolojik fantastik öğeleri harmanlayan görsel bir şölen.",
  },
  tt1355644: {
    overview:
      "Uzak bir koloni gezegenine 120 yıllık yolculuk yapan dev uzay gemisindeki uyku kapsüllerinden biri arızalanınca mühendis Jim, varıştan 90 yıl önce uyanır. Sonsuz uzayın ortasında yalnızlıkla baş etmeye çalışırken aldığı tartışmalı bir karar, hem kendi hayatını hem de gemideki binlerce yolcunun kaderini değiştirir.",
  },
  tt8772262: {
    overview:
      "Ağır bir kayıp yaşayan Dani, ilişkileri pamuk ipliğine bağlı sevgilisi ve arkadaşlarıyla birlikte İsveç'in güneş batmayan kırsalında 90 yılda bir düzenlenen geleneksel yaz dönümü festivaline katılır. Parlak gün ışığının ve çiçekli ayinlerin ardında giderek tekinsizleşen psikolojik bir kâbus gizlidir.",
  },
  tt3385516: {
    overview:
      "Binlerce yıllık uykusundan uyanan ilk ve en güçlü mutant Apocalypse, zayıf gördüğü insan uygarlığını yok edip yeni bir düzen kurmak için dört güçlü mutantı yanına çeker. Profesör X ve genç X-Men ekibi, dünyayı kurtarmak için tarihlerindeki en yıkıcı sınavla yüzleşir.",
  },
  tt6264654: {
    overview:
      "Her gün aynı rutinle banka memurluğu yapan Guy, aslında açık dünya bir aksiyon video oyunundaki sıradan bir arka plan karakteri olduğunu keşfeder. Kendi hikâyesinin kahramanı olmaya karar verince oyunun tüm kurallarını altüst eden neşeli ve yaratıcı bir maceraya atılır.",
  },
  tt2382320: {
    overview:
      "Aktif görevden ayrılıp Jamaika'da sakin bir hayata çekilen James Bond'un huzuru, eski dostu Felix Leiter'ın yardım çağrısıyla bozulur. Kaçırılan bir bilim insanını kurtarma görevi, Bond'u ölümcül yeni bir teknolojiye sahip gizemli bir düşmanın ve kendi geçmişinin tam ortasına sürükler.",
  },
  tt2584384: {
    overview:
      "İkinci Dünya Savaşı'nın son günlerinde Almanya'da yaşayan hayalperest çocuk Jojo, annesinin evin tavan arasında genç bir Yahudi kızı sakladığını keşfedince inandığı tüm kör fanatizm sarsılır. Taika Waititi'nin keskin hicviyle kahkahayı ve derin hüznü aynı potada eriten Oscar ödüllü bir başyapıt.",
  },
  tt3480822: {
    overview:
      "Yenilmezler bölündükten sonra kaçak durumuna düşen Natasha Romanoff, geçmişiyle bağlantılı karanlık bir komployla yüzleşmek zorunda kalır. Bir zamanlar ailesi saydığı eski casuslarla yeniden bir araya gelerek kendisini bir suikastçıya dönüştüren Kızıl Oda'nın defterini sonsuza dek kapatmaya çalışır.",
  },
  tt6146586: {
    overview:
      "Continental kurallarını çiğnediği için başına 14 milyon dolarlık ödül konulan John Wick, New York sokaklarından Kazablanka çöllerine uzanan amansız bir hayatta kalma mücadelesi verir. Her köşe başında yeni bir suikastçıyla karşılaşırken Yüksek Şura'ya karşı tek bir çıkış yolu arar.",
  },
  tt12361974: {
    overview:
      "Superman'in büyük fedakârlığının boşa gitmemesini isteyen Bruce Wayne, Diana Prince ile omuz omuza vererek gezegeni felaketten koruyacak kahramanlar birliğini kurar. Zack Snyder'ın dört saatlik yönetmen kurgusu, karakterlerin geçmişlerine derinlik katarak mitolojik ve karanlık bir süper kahraman destanı sunuyor.",
  },
  tt1302006: {
    overview:
      "Yaşlı savaş gazisi ve eski kamyon şoförü Frank Sheeran, 20. yüzyıl Amerika'sının gölgelerinde Bufalino suç ailesi ve efsanevi sendika lideri Jimmy Hoffa ile kurduğu kanlı dostlukları geriye dönüp anlatır. Martin Scorsese'nin ustalık eseri; sadakat, ihanet ve zamanın acımasız geçişi üzerine sarsıcı bir suç destanı.",
  },
};

const EXTRA_DEMO_USERS = [
  { email: "baris@sinekesif.com", username: "KinoBaris" },
  { email: "selin@sinekesif.com", username: "FilmSeverSelin" },
  { email: "can@sinekesif.com", username: "PerdeArkasiCan" },
  { email: "ece@sinekesif.com", username: "KlasikciEce" },
  { email: "emre@sinekesif.com", username: "GeceSeansiEmre" },
  { email: "burak@sinekesif.com", username: "YonetmenGozuBurak" },
  { email: "derya@sinekesif.com", username: "SinemaNotuDerya" },
];

const GENRE_OVERVIEW_FLAVOR: Record<string, string[]> = {
  Aksiyon: [
    "Yüksek tempolu aksiyon sahneleri ve dinamik kurgusuyla izleyiciyi ilk dakikalardan itibaren içine çekiyor.",
    "Nefes kesen kovalamacalar ve gerilim yüklü çatışmalarla adrenalin düzeyini final anına kadar canlı tutuyor.",
  ],
  Dram: [
    "Karakterlerin iç dünyasına odaklanan güçlü anlatımı ve derin insani çatışmalarıyla akılda kalıcı bir iz bırakıyor.",
    "Duygusal yoğunluğu yüksek sahneleri ve samimi diyaloglarıyla izleyiciyi karakterlerle güçlü bir bağ kurmaya davet ediyor.",
  ],
  "Bilim Kurgu": [
    "Özgün dünyası, yaratıcı fikirleri ve düşündürücü atmosferiyle bilim kurgu meraklılarına zengin bir seyir deneyimi sunuyor.",
    "Geleceğe ve insan doğasına dair çarpıcı sorular sorarken görsel ölçeğiyle dikkat çekiyor.",
  ],
  Gerilim: [
    "Her sahnede tırmanan belirsizlik ve psikolojik baskıyla izleyiciyi son ana kadar diken üstünde tutuyor.",
    "Sürpriz gelişmeleri ve karanlık atmosferiyle tempolu bir gerilim deneyimi vadediyor.",
  ],
  Komedi: [
    "Esprili diyalogları, sıcak karakter dinamikleri ve akıcı temposuyla keyifli bir seyir sunuyor.",
    "Mizah duygusunu güncel gözlemlerle harmanlayarak izleyiciye yüz güldüren bir sinema molası veriyor.",
  ],
  Suç: [
    "Yeraltı dünyasının kurallarını, ahlaki ikilemleri ve gerilim dolu hesaplaşmaları sürükleyici bir dille ekrana taşıyor.",
    "Katmanlı hikâye örgüsü ve sert atmosferiyle polisiye-suç sineması tutkunlarına hitap ediyor.",
  ],
  Korku: [
    "Gergin ses tasarımı, tekinsiz mekân kullanımı ve ürpertici sahneleriyle korku sineması severlerin nabzını yükseltiyor.",
    "Bilinmezlikten beslenen atmosferiyle karanlık ve sarsıcı bir seyir vadediyor.",
  ],
  Gizem: [
    "İpuçlarını ustalıkla serpiştiren kurgusuyla izleyiciyi hikâyenin son dakikasına kadar tahmin yürütmeye teşvik ediyor.",
    "Çözülmeyi bekleyen sırları ve katmanlı anlatımıyla merak duygusunu hiç düşürmüyor.",
  ],
  Romantik: [
    "İçten duyguları, samimi karakter ilişkileri ve zarif atmosferiyle kalbe dokunan bir anlatım yakalıyor.",
    "Aşk, zamanlama ve insan ilişkilerinin kırılganlığı üzerine sıcak bir sinema deneyimi sunuyor.",
  ],
  Animasyon: [
    "Yaratıcı görsel dünyası, renkli karakterleri ve her yaştan izleyiciye dokunan temalarıyla öne çıkıyor.",
    "Özenli animasyon işçiliği ve duygusal hikâyesiyle hem çocuklara hem yetişkinlere hitap ediyor.",
  ],
  Fantastik: [
    "Hayal gücünün sınırlarını zorlayan evreni ve görkemli atmosferiyle izleyiciyi bambaşka bir dünyaya davet ediyor.",
    "Mitolojik ve masalsı unsurları güçlü bir görsel anlatımla birleştiriyor.",
  ],
  Macera: [
    "Bilinmeyen coğrafyalara uzanan soluksuz yolculuğu ve keşif ruhuyla sürükleyici bir tempo sunuyor.",
    "Tehlikelerle dolu serüveni ve güçlü ekip dinamikleriyle eğlenceli bir sinema deneyimi vadediyor.",
  ],
  Tarih: [
    "Dönemin ruhunu yansıtan kostüm ve mekân detaylarıyla geçmişin kritik anlarına etkileyici bir pencere açıyor.",
    "Tarihsel arka planı insani bir hikâyeyle buluşturarak izleyiciyi geçmiş bir çağın içine taşıyor.",
  ],
};

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pick<T>(arr: T[], seed: number): T {
  return arr[seed % arr.length];
}

function cleanOverviewArtifacts(raw: string): string {
  let text = raw
    // Başta yer alan (İngilizce özgün adıyla ...), (orijinal adı: ...), (Orijinali: ...) bloklarını temizle
    .replace(
      /\s*\((?:İngilizce[^)]*|orijinal[^)]*|özgün[^)]*|Türkçe:[^)]*|ekranda[^)]*|kısaca[^)]*)\)/gi,
      ""
    )
    // Nokta sonrası eksik boşluk düzeltmesi ("filmi.Yıldız" -> "filmi. Yıldız")
    .replace(/([a-zçğıöşü])\.([A-ZÇĞİÖŞÜ])/g, "$1. $2")
    // Güncelliğini yitirmiş Wikipedia gelecek zaman ifadeleri
    .replace(/\byayınlanacak\b/gi, "vizyona giren")
    .replace(/\bgösterime girecek olan\b/gi, "vizyona giren")
    .replace(/\s+/g, " ")
    .trim();

  // Wikipedia exsentences=3 nedeniyle "Jr.", "18.", "Dr." gibi yerde kesilen son parçayı temizle
  const truncatedTail = /\s+(?:ve\s+[A-ZÇĞİÖŞÜ][^\.]*Jr\.|\(MCU\)\s*\d+\.|\d+\.)$/;
  if (truncatedTail.test(text)) {
    const sentences = text.split(/(?<=[.!?])\s+/);
    if (sentences.length > 1) {
      sentences.pop();
      text = sentences.join(" ").trim();
    }
  }

  return text;
}

function isBareImdbStub(overview: string): boolean {
  return (
    overview.includes("IMDb'de") &&
    overview.includes("puan almıştır.") &&
    overview.length < 185
  );
}

function buildRichTurkishOverview(movie: {
  id: number;
  imdbId: string | null;
  title: string;
  overview: string;
  releaseYear: number;
  runtime: number;
  genresJson: string;
  director: string;
  castJson: string;
  imdbRating: number;
  imdbVotes: number;
  dataSource: string;
}): { title?: string; overview: string } {
  if (movie.imdbId && HANDCRAFTED_OVERVIEWS[movie.imdbId]) {
    return HANDCRAFTED_OVERVIEWS[movie.imdbId];
  }

  // CURATED filmlerin özenli özetlerine dokunma
  if (movie.dataSource === "CURATED") {
    return { overview: movie.overview };
  }

  const genres = safeJsonParse<string[]>(movie.genresJson, ["Dram"]);
  const cast = safeJsonParse<CastMember[]>(movie.castJson, []);
  const primaryGenre = genres[0] ?? "Dram";
  const seed = hashSeed(`${movie.id}:${movie.title}`);

  const flavorList =
    GENRE_OVERVIEW_FLAVOR[primaryGenre] ?? GENRE_OVERVIEW_FLAVOR.Dram;
  const flavorSentence = pick(flavorList, seed);

  const hasKnownDirector =
    movie.director &&
    movie.director !== "IMDb Kayıtlı" &&
    movie.director !== "Bilinmiyor";

  const topCastNames = cast
    .slice(0, 3)
    .map((c) => c.name)
    .filter(Boolean);

  if (movie.dataSource === "ENRICHED") {
    const cleaned = cleanOverviewArtifacts(movie.overview);
    // Özet yeterince uzunsa ve yalnızca kuru künye değilse temizlenmiş halini koru
    const isDryCreditOnly =
      cleaned.length < 230 ||
      (!cleaned.includes("konu") &&
        !cleaned.includes("hikâye") &&
        !cleaned.includes("hikaye") &&
        !cleaned.includes("anlat") &&
        !cleaned.includes("mücadele") &&
        !cleaned.includes("yaşa") &&
        !cleaned.includes("keşf") &&
        cleaned.length < 340);

    if (!isDryCreditOnly && cleaned.length >= 220) {
      return { overview: cleaned };
    }

    const extraParts: string[] = [];
    if (!cleaned.includes(flavorSentence.slice(0, 20))) {
      extraParts.push(flavorSentence);
    }
    if (
      movie.imdbRating >= 7.5 &&
      movie.imdbVotes >= 50000 &&
      !cleaned.includes("IMDb puanı toplayan yapım")
    ) {
      extraParts.push(
        `İzleyicilerden ${movie.imdbRating.toFixed(1)} IMDb puanı toplayan yapım, ${movie.releaseYear} yılının en çok konuşulan ${primaryGenre.toLocaleLowerCase("tr-TR")} filmleri arasında gösteriliyor.`
      );
    } else if (
      movie.runtime > 0 &&
      movie.runtime <= 105 &&
      !cleaned.includes("sıkı temposuyla tek solukta")
    ) {
      extraParts.push(
        `${movie.runtime} dakikalık sıkı temposuyla tek solukta izlenebilecek bir seçenek sunuyor.`
      );
    }

    const combined = [cleaned, ...extraParts].join(" ").replace(/\s+/g, " ").trim();
    return { overview: combined };
  }

  // IMDB_DATASET kayıtları için kuru tek cümle yerine zengin, akıcı Türkçe açıklama
  if (!isBareImdbStub(movie.overview) && movie.overview.length >= 160) {
    return { overview: cleanOverviewArtifacts(movie.overview) };
  }

  const genreLabel = genres.slice(0, 3).join(", ").toLocaleLowerCase("tr-TR");
  const directorLead = hasKnownDirector
    ? `${movie.director} imzalı `
    : "";
  const castTail =
    topCastNames.length > 0
      ? ` Oyuncu kadrosunda ${topCastNames.join(", ")} gibi isimler öne çıkıyor.`
      : "";

  const pacingNote =
    movie.runtime > 0 && movie.runtime <= 100
      ? `${movie.runtime} dakikalık kompakt süresiyle tempolu bir izleme sunan yapım,`
      : movie.runtime >= 140
        ? `${movie.runtime} dakikalık geniş anlatısıyla hikâyesini aceleye getirmeden işleyen yapım,`
        : `${movie.runtime} dakikalık dengeli akışıyla öne çıkan yapım,`;

  const ratingTail =
    movie.imdbRating > 0 && movie.imdbVotes > 0
      ? ` IMDb'de ${movie.imdbVotes.toLocaleString("tr-TR")} oy üzerinden ${movie.imdbRating.toFixed(1)}/10 puan ortalamasına sahip.`
      : "";

  const richStub =
    `${directorLead}${movie.releaseYear} yapımı "${movie.title}", ${genreLabel} türlerini bir araya getiriyor. ${flavorSentence} ${pacingNote}${ratingTail}${castTail}`
      .replace(/\s+/g, " ")
      .trim();

  return { overview: richStub };
}

// --- Yorum Üretim Havuzları (Her filme özgü, özgün Türkçe demo topluluk yorumları) ---

const HIGH_OPENERS = [
  "Beklentimin çok üzerinde çıktı, bittikten sonra bile sahneleri uzun süre aklımdan çıkmadı.",
  "Baştan sona özenle kurulmuş atmosferi ve güçlü anlatımıyla gerçekten özel bir sinema deneyimi.",
  "Son dönemde izlediğim en dengeli ve etkileyici yapımlardan biri oldu, kesinlikle izleme listesinde olmalı.",
  "İlk dakikalardan itibaren hikâyenin içine çeken, temposunu hiç düşürmeyen harika bir film.",
  "Hem görsel dili hem de karakter derinliği açısından türünün en güçlü örneklerinden biri.",
  "Tekrar tekrar izlenebilecek kadar katmanlı, her detayında emek hissedilen bir yapım.",
  "Müzikleri, görüntü yönetimi ve oyunculuk performansları birbirini kusursuz tamamlıyor.",
  "Sinemada izlenmeyi sonuna kadar hak eden, finaline kadar merakı diri tutan çok sağlam bir iş.",
];

const MID_OPENERS = [
  "Akşam keyifle açılabilecek, temposu yerinde ve izlemesi rahat bir film.",
  "Bazı küçük aksaklıkları olsa da genel atmosferi ve oyunculuklarıyla kendini rahatlıkla izlettiriyor.",
  "Türün meraklılarını tatmin edecek düzeyde, akıcı ve dengeli bir yapım olmuş.",
  "İlk yarısı biraz sakin ilerlese de ikinci yarıda vites yükseltip güzel bir finale bağlanıyor.",
  "Abartısız ama samimi anlatımı sayesinde sıkmadan akıp giden hoş bir seyirlik.",
  "Klasik bir başyapıt iddiasında değil ama kendi kulvarında görevini gayet iyi yerine getiriyor.",
  "Görsel atmosferi ve birkaç unutulmaz sahnesi filmi ortalamanın üzerine taşımayı başarıyor.",
  "Hafta sonu kafa dağıtmak için seçtim, beklediğimden daha keyifli vakit geçirdim.",
];

const MIXED_OPENERS = [
  "Fikri oldukça ilgi çekici ancak senaryo bazı noktalarda potansiyelini tam kullanamamış.",
  "Görsel olarak tatmin edici sahneleri var fakat hikâye akışı yer yer dağınık kalıyor.",
  "Türün sıkı takipçileri için izlenebilir ama genel izleyiciye biraz tekdüze gelebilir.",
  "Oyunculuk çabası takdire değer olsa da kurguda daha sıkı bir ritim aradım.",
  "Beklentiyi çok yüksek tutmadan izlendiğinde keyif veren ama akılda kalıcılığı sınırlı bir yapım.",
  "Atmosfer kurma konusunda başarılı, ancak final bölümü biraz aceleye getirilmiş hissi veriyor.",
];

const GENRE_COMMENTS: Record<string, string[]> = {
  Aksiyon: [
    "Aksiyon koreografisi ve kamera hareketleri hiç göz yormadan yüksek enerji veriyor.",
    "Çatışma ve kovalamaca sahneleri özenle çekilmiş, aksiyon dozajı yerinde.",
    "Temposu neredeyse hiç düşmüyor, özellikle son bölümdeki aksiyon sekansı çok iyiydi.",
  ],
  Dram: [
    "Karakterlerin duygusal dönüşümü çok gerçekçi işlenmiş, birkaç sahnede gerçekten etkiledi.",
    "Abartılı melodrama kaçmadan derin bir insan hikâyesi anlatmayı başarmış.",
    "Diyalogların doğallığı ve duygusal tonu filmi çok samimi kılıyor.",
  ],
  "Bilim Kurgu": [
    "Kurduğu evrenin detayları ve bilim kurgu fikirleri izledikten sonra bile düşündürüyor.",
    "Görsel efektler yalnızca şov için değil, hikâyenin atmosferini büyütmek için kullanılmış.",
    "Bilim kurgu severlerin bayılacağı özgün dokunuşlar ve şık bir tasarım dili var.",
  ],
  Gerilim: [
    "Gerilim duygusunu ucuz şoklarla değil, sağlam bir atmosfer ve merakla kuruyor.",
    "Son sahneye kadar kimin ne sakladığını merak ederek izledim, tansiyon çok iyi yönetilmiş.",
    "Ses kullanımı ve karanlık atmosfer gerilimi sürekli diri tutuyor.",
  ],
  Komedi: [
    "Zorlama esprilerden uzak, zamanlaması tutarlı ve gerçekten gülümseten sahneler var.",
    "Karakterler arası kimya çok iyi tutmuş, diyaloglar bolca keyif veriyor.",
    "Modu düşük bir günde açıp keyiflenmek için birebir, oldukça eğlenceli.",
  ],
  Suç: [
    "Suç dünyasının gerilimini ve karakterlerin gri alanlarını çok iyi yansıtmış.",
    "Kedi-fare dinamiği ve zekice kurgulanmış planlar izlerken heyecanı yüksek tutuyor.",
    "Sert atmosferi ve sürpriz hamleleriyle polisiye-suç sevenleri fazlasıyla memnun eder.",
  ],
  Korku: [
    "Korku atmosferi yavaş yavaş işliyor, gece ışıkları kapatıp izleyenleri epey gerecektir.",
    "Klişelere yaslanmak yerine tekinsiz bir huzursuzluk yaratması çok hoşuma gitti.",
    "Mekân tasarımı ve gerilim müziği korku hissini başarıyla katlıyor.",
  ],
  Gizem: [
    "Senaryodaki ipuçları çok temiz yerleştirilmiş, parçalar birleşince taşlar yerine oturuyor.",
    "İzleyiciyi sürekli teori üretmeye iten sürükleyici bir gizem kurgusu var.",
    "Ters köşeleri zorlama hissettirmeden hikâyeye doğal biçimde yedirmiş.",
  ],
  Romantik: [
    "İki karakter arasındaki kimya çok doğal, ekrandan sıcaklığı hissediliyor.",
    "Klişe romantizm kalıplarının ötesine geçip içten bir duygu yakalamayı başarmış.",
    "Müzikleri ve görsel tonuyla romantik dram sevenlerin kalbine dokunacak bir iş.",
  ],
  Animasyon: [
    "Animasyon kalitesi ve renk paleti tek kelimeyle büyüleyici, her karesi tablo gibi.",
    "Hem küçük izleyicileri eğlendiren hem de yetişkinlere dokunan çok akıllı bir senaryosu var.",
    "Görsel yaratıcılığı ve duygusal finaliyle animasyon sinemasının gücünü yine gösteriyor.",
  ],
  Fantastik: [
    "Yarattığı fantastik dünya detaylarıyla inandırıcı, insanı içine çeken bir büyüye sahip.",
    "Sanat yönetimi ve kostüm tasarımı atmosferi çok üst bir seviyeye taşımış.",
    "Epik atmosferi ve masalsı tonuyla gerçeklikten güzel bir kaçış sunuyor.",
  ],
  Macera: [
    "Yolculuk hissi ve keşif heyecanı baştan sona çok canlı tutulmuş.",
    "Ekip içi diyaloglar ve tempolu macera sahneleri filmi çok akıcı yapıyor.",
    "Büyük ekranda izlemesi ayrı keyif veren geniş ölçekli bir serüven olmuş.",
  ],
  Tarih: [
    "Dönem atmosferi, mekânlar ve kostümler gerçekten o yıllara götürüyor.",
    "Tarihi olayları kuru bir belgesel gibi değil, sürükleyici bir dram olarak aktarmış.",
    "Dönemin ruhunu ve karakterlerin yaşadığı ikilemleri etkileyici biçimde yansıtıyor.",
  ],
};

const CLOSINGS_HIGH = [
  "Sinema severlere gönül rahatlığıyla tavsiye ederim.",
  "İzleme listenizde üst sıralara çekmeye kesinlikle değer.",
  "Fırsat bulunca mutlaka yüksek sesle ve dikkatle izleyin.",
  "Yıl sonu favori listemde kendine rahatlıkla yer buldu.",
  "Uzun süre unutamayacağım yapımlardan biri oldu.",
];

const CLOSINGS_MID = [
  "Keyifli bir film akşamı için güzel bir alternatif.",
  "Boş bir akşamda şans vermeye kesinlikle değer.",
  "Türünü sevenler pişman olmadan izleyecektir.",
  "Beklentiyi dengeli tuttuğunuzda gayet tatmin edici.",
];

const REPLY_TEMPLATES = [
  "Kesinlikle katılıyorum, özellikle atmosfer ve müzik kullanımı beni de çok yakaladı.",
  "Ben de benzer düşünüyorum; ikinci kez izlediğimde detaylar daha da anlam kazandı.",
  "Güzel tespit! Oyunculuk performansları filmin en güçlü yanlarından biri gerçekten.",
  "Aynı hislerle ayrıldım ekrandan, tavsiye üzerine izleyip çok memnun kalmıştım.",
  "Özellikle final bölümündeki tempo beni de şaşırttı, listemde üst sıralarda.",
];

function computeReviewRating(imdbRating: number, offset: number): number {
  const base = imdbRating > 0 ? imdbRating : 6.8;
  const raw = Math.round(base + offset);
  return Math.max(4, Math.min(10, raw));
}

function generateReviewText(
  movie: {
    id: number;
    title: string;
    releaseYear: number;
    runtime: number;
    genresJson: string;
    director: string;
    castJson: string;
    imdbRating: number;
  },
  variantIdx: number
): string {
  const genres = safeJsonParse<string[]>(movie.genresJson, ["Dram"]);
  const cast = safeJsonParse<CastMember[]>(movie.castJson, []);
  const primaryGenre = genres[0] ?? "Dram";
  const secondaryGenre = genres[1];
  const seed = hashSeed(`${movie.id}:rev:${variantIdx}`);

  const tier =
    movie.imdbRating >= 7.6 ? "high" : movie.imdbRating >= 6.4 ? "mid" : "mixed";

  const openerPool =
    tier === "high"
      ? HIGH_OPENERS
      : tier === "mid"
        ? MID_OPENERS
        : MIXED_OPENERS;
  const opener = pick(openerPool, seed);

  const genrePool = GENRE_COMMENTS[primaryGenre] ?? GENRE_COMMENTS.Dram;
  const genreLine = pick(genrePool, seed >> 3);

  const hasKnownDirector =
    movie.director &&
    movie.director !== "IMDb Kayıtlı" &&
    movie.director !== "Bilinmiyor";

  const leadActor = cast[0]?.name;

  let middleNote = "";
  if (variantIdx === 0 && hasKnownDirector) {
    middleNote = `${movie.director}'ın yönetmenlik dokunuşu sahne geçişlerinde net biçimde hissediliyor.`;
  } else if (variantIdx === 1 && leadActor) {
    middleNote = `${leadActor} performansıyla filmi sırtlamış, karakterine gerçek bir ağırlık katmış.`;
  } else if (secondaryGenre && GENRE_COMMENTS[secondaryGenre]) {
    middleNote = pick(GENRE_COMMENTS[secondaryGenre], seed >> 5);
  } else if (movie.runtime > 0 && movie.runtime <= 105) {
    middleNote = `${movie.runtime} dakikalık süresi sayesinde gereksiz uzatmalara hiç düşmeden akıyor.`;
  } else if (movie.runtime >= 145) {
    middleNote = `Süresi uzun görünse de hikâyenin ritmi sayesinde zamanın nasıl geçtiğini fark etmiyorsunuz.`;
  }

  const closing =
    tier === "high"
      ? pick(CLOSINGS_HIGH, seed >> 7)
      : pick(CLOSINGS_MID, seed >> 7);

  if (variantIdx === 0) {
    return [opener, genreLine, middleNote, closing].filter(Boolean).join(" ");
  }
  if (variantIdx === 1) {
    return [genreLine, middleNote || opener, closing].filter(Boolean).join(" ");
  }
  return [
    `${movie.releaseYear} yapımları arasında "${movie.title}" kesinlikle dikkat çekiyor.`,
    middleNote || opener,
    genreLine,
  ]
    .filter(Boolean)
    .join(" ");
}

async function ensureDemoUsers(): Promise<string[]> {
  const randomPasswordHash = await bcrypt.hash(
    process.env.NODE_ENV !== "production"
      ? "demo1234"
      : crypto.randomBytes(24).toString("hex"),
    10
  );

  for (const u of EXTRA_DEMO_USERS) {
    await prisma.user.upsert({
      where: { email: u.email },
      create: {
        email: u.email,
        username: u.username,
        passwordHash: randomPasswordHash,
        role: "USER",
      },
      update: {},
    });
  }

  const users = await prisma.user.findMany({
    select: { id: true },
    orderBy: { createdAt: "asc" },
  });
  return users.map((u) => u.id);
}

async function main() {
  const startTime = Date.now();
  const userIds = await ensureDemoUsers();
  console.log(`Aktif demo topluluk hesabı: ${userIds.length}`);

  // 1. Tüm filmlerin açıklamalarını geliştir
  const movies = await prisma.movieCache.findMany({
    select: {
      id: true,
      imdbId: true,
      title: true,
      overview: true,
      releaseYear: true,
      runtime: true,
      genresJson: true,
      director: true,
      castJson: true,
      imdbRating: true,
      imdbVotes: true,
      dataSource: true,
      commentCount: true,
    },
  });

  console.log(`Toplam film taranıyor: ${movies.length}`);

  let overviewEnhancedCount = 0;
  let titleFixedCount = 0;

  // Performans için transaction batch'leriyle güncelle
  const updateBatch: { id: number; title?: string; overview: string }[] = [];

  for (const movie of movies) {
    const enhanced = buildRichTurkishOverview(movie);
    const titleChanged = Boolean(enhanced.title && enhanced.title !== movie.title);
    const overviewChanged = enhanced.overview !== movie.overview;

    if (titleChanged || overviewChanged) {
      updateBatch.push({
        id: movie.id,
        ...(titleChanged ? { title: enhanced.title } : {}),
        overview: enhanced.overview,
      });
      if (overviewChanged) overviewEnhancedCount++;
      if (titleChanged) titleFixedCount++;
    }
  }

  const txChunkSize = 500;
  for (let i = 0; i < updateBatch.length; i += txChunkSize) {
    const slice = updateBatch.slice(i, i + txChunkSize);
    await prisma.$transaction(
      slice.map((item) =>
        prisma.movieCache.update({
          where: { id: item.id },
          data: {
            ...(item.title ? { title: item.title } : {}),
            overview: item.overview,
          },
        })
      )
    );
  }

  console.log(
    `Açıklama geliştirme tamamlandı: ${overviewEnhancedCount} özet zenginleştirildi, ${titleFixedCount} başlık güncellendi.`
  );

  // 2. Mevcut yorum sayılarını kontrol et (idempotent çalışma için)
  const existingCounts = await prisma.comment.groupBy({
    by: ["movieId"],
    where: { parentId: null, isHidden: false },
    _count: { id: true },
  });
  const countByMovie = new Map<number, number>(
    existingCounts.map((c) => [c.movieId, c._count.id])
  );

  const now = Date.now();
  const newComments: {
    id: string;
    movieId: number;
    userId: string;
    parentId: string | null;
    rating: number | null;
    content: string;
    isSpoiler: boolean;
    upvotesCount: number;
    isHidden: boolean;
    createdAt: Date;
    updatedAt: Date;
  }[] = [];

  let showcaseReplyCount = 0;

  for (const movie of movies) {
    const existing = countByMovie.get(movie.id) ?? 0;
    const isShowcase =
      movie.dataSource === "CURATED" || movie.dataSource === "ENRICHED";
    const targetCount = isShowcase ? 3 : 2;
    const needed = Math.max(0, targetCount - existing);
    if (needed === 0) continue;

    const baseSeed = hashSeed(`movie:${movie.id}`);
    const ratingsOffsets = [0.6, -0.4, 0.2];
    let firstRootId: string | null = null;
    let firstRootUserIdx = 0;

    for (let k = 0; k < needed; k++) {
      const variantIdx = existing + k;
      const userIdx = (baseSeed + variantIdx * 3) % userIds.length;
      const userId = userIds[userIdx];
      const commentId = `cm_demo_${movie.id}_${variantIdx}`;
      if (k === 0) {
        firstRootId = commentId;
        firstRootUserIdx = userIdx;
      }

      const daysAgo = 2 + ((baseSeed + variantIdx * 17) % 180);
      const createdAt = new Date(now - daysAgo * 86_400_000);
      const popularityBoost = isShowcase
        ? 4 + ((baseSeed + variantIdx * 7) % 24)
        : (baseSeed + variantIdx * 5) % 6;

      newComments.push({
        id: commentId,
        movieId: movie.id,
        userId,
        parentId: null,
        rating: computeReviewRating(
          movie.imdbRating,
          ratingsOffsets[variantIdx % ratingsOffsets.length]
        ),
        content: generateReviewText(movie, variantIdx),
        isSpoiler: false,
        upvotesCount: popularityBoost,
        isHidden: false,
        createdAt,
        updatedAt: createdAt,
      });
    }

    // Vitrin filmlerinin yaklaşık yarısına doğal bir yanıt (thread) ekle
    if (isShowcase && firstRootId && existing === 0 && baseSeed % 2 === 0) {
      const replyUserIdx = (firstRootUserIdx + 2) % userIds.length;
      const replyDate = new Date(now - (1 + (baseSeed % 20)) * 86_400_000);
      newComments.push({
        id: `cm_demo_rep_${movie.id}`,
        movieId: movie.id,
        userId: userIds[replyUserIdx],
        parentId: firstRootId,
        rating: null,
        content: pick(REPLY_TEMPLATES, baseSeed >> 4),
        isSpoiler: false,
        upvotesCount: 1 + (baseSeed % 7),
        isHidden: false,
        createdAt: replyDate,
        updatedAt: replyDate,
      });
      showcaseReplyCount++;
    }
  }

  console.log(
    `Eklenecek yeni topluluk yorumu: ${newComments.length} (iç içe yanıt: ${showcaseReplyCount})`
  );

  // Hızlı toplu ekleme (önce kök yorumlar, sonra yanıtlar — FK güvenliği için)
  const rootInserts = newComments.filter((c) => c.parentId === null);
  const replyInserts = newComments.filter((c) => c.parentId !== null);
  const insertChunkSize = 1000;
  for (let i = 0; i < rootInserts.length; i += insertChunkSize) {
    await prisma.comment.createMany({
      data: rootInserts.slice(i, i + insertChunkSize),
    });
  }
  for (let i = 0; i < replyInserts.length; i += insertChunkSize) {
    await prisma.comment.createMany({
      data: replyInserts.slice(i, i + insertChunkSize),
    });
  }

  // 3. Tüm filmlerin commentCount ve communityRating istatistiklerini tek SQL ile güncelle
  await prisma.$executeRawUnsafe(`
    UPDATE MovieCache
    SET
      commentCount = COALESCE((
        SELECT COUNT(*)
        FROM Comment
        WHERE Comment.movieId = MovieCache.id AND Comment.isHidden = 0
      ), 0),
      communityRating = COALESCE((
        SELECT ROUND(AVG(CAST(Comment.rating AS REAL)), 1)
        FROM Comment
        WHERE Comment.movieId = MovieCache.id
          AND Comment.isHidden = 0
          AND Comment.parentId IS NULL
          AND Comment.rating IS NOT NULL
      ), 0)
  `);

  const finalCommentCount = await prisma.comment.count({ where: { isHidden: false } });
  const moviesWithComments = await prisma.movieCache.count({
    where: { commentCount: { gt: 0 } },
  });
  const durationSec = ((Date.now() - startTime) / 1000).toFixed(1);

  console.log(
    `Tamamlandı (${durationSec} sn)! Toplam aktif yorum: ${finalCommentCount.toLocaleString("tr-TR")}, yorumlu film: ${moviesWithComments.toLocaleString("tr-TR")}/${movies.length.toLocaleString("tr-TR")}`
  );
}

main()
  .catch((err) => {
    console.error("İçerik geliştirme hatası:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
