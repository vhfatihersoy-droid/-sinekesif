import crypto from "node:crypto";
import { prisma } from "../src/lib/db";
import { safeJsonParse } from "../src/lib/utils";
import type { CastMember } from "../src/types/movie";

interface HandcraftedReview {
  rating: number;
  content: string;
  isSpoiler?: boolean;
  reply?: string;
}

const HANDCRAFTED_SERIES_REVIEWS: Record<string, HandcraftedReview[]> = {
  tt0903747: [
    {
      rating: 10,
      content:
        "Walter White'ın sessiz bir kimya öğretmeninden Heisenberg'e dönüşümünü beş sezon boyunca milim milim işliyor. Bryan Cranston'ın oyunculuğu televizyon tarihinin zirvesi.",
      reply:
        "Özellikle 'Ozymandias' bölümündeki telefon konuşması sahnesi hâlâ izlediğim en sarsıcı 5 dakika.",
    },
    {
      rating: 10,
      content:
        "İlk sezon temposunu yavaş bulanlar oluyor ama 2. sezondan sonra sabaha kadar bölüm açtırıyor. Jesse Pinkman ile kurulan o toksik baba-oğul dinamiği kusursuz yazılmış.",
    },
    {
      rating: 10,
      content:
        "Gus Fring'in sahneye girdiği andan itibaren gerilim bambaşka bir seviyeye çıkıyor. Finalde Walter'ın Skyler'a 'Bunu kendim için yaptım' diye itiraf ettiği an dizinin tüm özeti.",
      isSpoiler: true,
    },
    {
      rating: 9,
      content:
        "Renk paletinden kamera açılarına kadar her kare bir sinema filmi titizliğinde. Hiçbir sezon kendini tekrar etmeden tam zirvede final yapmayı başarmış nadir dizi.",
    },
    {
      rating: 9,
      content:
        "Hank'in tuvaletteki kitabı bulup Walter'ın kimliğini çözdüğü bölümde nefesim kesilmişti. O gerilimi yıllar sonra bile unutamıyorum.",
      isSpoiler: true,
      reply:
        "Garajdaki yüzleşme sahnesi de hemen ardından geliyor, resmen televizyon dersi.",
    },
    {
      rating: 10,
      content:
        "Bir kez bitirdikten sonra çıtayı o kadar yukarı koyuyor ki uzun süre başka hiçbir suç dizisinden aynı tadı alamıyorsunuz. Vince Gilligan başyapıtı.",
    },
    {
      rating: 8,
      content:
        "Fly bölümü beni biraz yormuştu ama genel bütüne baktığında karakter psikolojisini bu kadar dürüst anlatan başka yapım yok.",
    },
    {
      rating: 10,
      content:
        "Saul Goodman, Mike Ehrmantraut, Gus Fring... Yan karakterlerin her biri tek başına kendi dizisini taşıyacak kadar derin yazılmış.",
    },
  ],
  tt0944947: [
    {
      rating: 9,
      content:
        "İlk 4 sezon televizyon tarihinin açık ara en iyi politik fantezi dizisi. Tyrion Lannister'ın mahkeme konuşması ve diyalog kalitesi olağanüstü.",
      reply:
        "Kesinlikle katılıyorum, George R.R. Martin'in kitaplarına sadık kaldığı dönemlerde hiçbir sahne boş değildi.",
    },
    {
      rating: 10,
      content:
        "Kızıl Düğün (Red Wedding) bölümünü izlediğim gece ekrana dakikalarca boş boş bakmıştım. Ana karakterlerin bile güvende olmadığı hissini bu kadar iyi veren başka dizi yok.",
      isSpoiler: true,
    },
    {
      rating: 8,
      content:
        "Son iki sezon aceleye getirilmiş olsa da prodüksiyon ölçeği, Ramin Djawadi'nin müzikleri ve Piçlerin Savaşı gibi bölümler hâlâ rakipsiz.",
    },
    {
      rating: 9,
      content:
        "Sadece ejderha ve savaş dizisi değil; güç, ihanet ve aile içi dengeler üzerine müthiş bir satranç oyunu. Lena Headey'nin Cersei performansı ödüllük.",
    },
    {
      rating: 7,
      content:
        "Final sezonu yüzünden 2 puan kırdım ama ilk 6 sezonun yarattığı o dev dünya ve atmosfer için yine de mutlaka izlenmeli.",
      reply:
        "6. sezon finalindeki 'Light of the Seven' sekansı tek başına bile diziyi efsane yapmaya yeter.",
    },
    {
      rating: 9,
      content:
        "Kostümler, mekanlar ve yüzlerce karakteri aynı anda yönetebilen kurgusuyla dizi sektörünün bütün kurallarını değiştirdi.",
    },
    {
      rating: 9,
      content:
        "Oberyn Martell vs Mountain düellosunun sonu hâlâ kabuslarıma giriyor. Şok etkisini en iyi kullanan yapım.",
      isSpoiler: true,
    },
  ],
  tt7366338: [
    {
      rating: 10,
      content:
        "Beş bölümde koca bir felaketi korku filmi gibi değil, insan vicdanı ve bürokrasi eleştirisi üzerinden anlatıyor. Tek bir gereksiz saniye yok.",
      reply:
        "Hildur Guðnadóttir'in nükleer santral seslerinden bestelediği müzikler gerilimi ikiye katlıyor.",
    },
    {
      rating: 10,
      content:
        "Jared Harris, Stellan Skarsgård ve Emily Watson üçlüsü muazzam oynamış. Özellikle 5. bölümdeki mahkeme sahnesinde reaktörün nasıl patladığını anlattıkları sekans ders niteliğinde.",
    },
    {
      rating: 10,
      content:
        "Çatıdaki grafitleri 90 saniyelik vardiyalarla temizledikleri sahnede nefes almayı unuttum. Bir hafta sonunda tek oturuşta bitirilebilecek en güçlü mini dizi.",
      isSpoiler: true,
    },
    {
      rating: 9,
      content:
        "Sovyet döneminin o boğucu atmosferini, kostümlerini ve mekanlarını o kadar gerçekçi kurmuşlar ki belgesel izliyormuş gibi hissediyorsunuz.",
    },
    {
      rating: 10,
      content:
        "İtfaiyecinin eşinin hastane sahneleri içimi parçaladı. 'Yalanların bedeli nedir?' sorusu dizi bittikten günler sonra bile aklımdan çıkmadı.",
      reply:
        "Finaldeki gerçek arşiv görüntüleri de boğazı düğümleyen çok zarif bir kapanıştı.",
    },
    {
      rating: 9,
      content:
        "Final yapmış, kısa ama etkisi yıllarca süren bir yapım arayan herkese ilk tavsiyem. 5 bölüm su gibi akıyor.",
    },
  ],
  tt0185906: [
    {
      rating: 10,
      content:
        "Easy Company'nin eğitim kampından Avrupa'nın kalbine uzanan yolculuğunu kahramanlık hamasetine kaçmadan, son derece insani bir dille anlatıyor.",
      reply:
        "Bölüm başlarındaki gerçek gazilerin röportajları diziyi başka bir duygusal boyuta taşıyor.",
    },
    {
      rating: 10,
      content:
        "Bastogne ormanlarındaki karlı bölümler ve sıhhiye Eugene Roe'nun gözünden anlatılan kısım sinema tarihinin en gerçekçi savaş sahnelerinden.",
    },
    {
      rating: 9,
      content:
        "Tom Hanks ve Steven Spielberg imzası her karede hissediliyor. 2001 yapımı olmasına rağmen görüntü kalitesi ve ses tasarımı bugünkü çoğu diziden iyi.",
    },
    {
      rating: 10,
      content:
        "Toplama kampını buldukları bölümde insanın kanı donuyor. Savaşın gerçek yüzünü bu kadar dürüst gösteren başka mini dizi izlemedim.",
      isSpoiler: true,
    },
    {
      rating: 9,
      content:
        "Damian Lewis'in Yüzbaşı Winters performansı çok sakin ama çok etkileyici. 10 bölüm boyunca bütün bölüğü kendi arkadaşın gibi benimsiyorsun.",
    },
  ],
  tt0141842: [
    {
      rating: 10,
      content:
        "Modern prestij televizyonunu başlatan dizi. Tony Soprano'nun hem acımasız bir mafya lideri hem de panik atak yaşayan bir aile babası olması muhteşem işlenmiş.",
      reply:
        "James Gandolfini'nin sadece bakışlarıyla ve nefes alışıyla kurduğu oyunculuk eşsiz.",
    },
    {
      rating: 10,
      content:
        "Dr. Melfi ile yapılan terapi seansları diziyi sıradan bir suç hikayesinden çıkarıp derin bir psikolojik portreye dönüştürüyor.",
    },
    {
      rating: 9,
      content:
        "Pine Barrens bölümü tek başına bir kara komedi şaheseri. Paulie ile Christopher'ın ormanda kaybolduğu sahnelerde gülmekten karnım ağrıdı.",
    },
    {
      rating: 9,
      content:
        "Finaldeki karanlık kesme sahnesi yıllardır tartışılıyor ama bence televizyon tarihinin en cesur ve en anlamlı kapanışı.",
      isSpoiler: true,
    },
    {
      rating: 8,
      content:
        "90'ların sonu temposuna alışmak ilk birkaç bölüm zaman alabiliyor ama karakterlere bağlandığınızda 6 sezon yetmiyor.",
    },
  ],
  tt0306414: [
    {
      rating: 10,
      content:
        "Sadece bir polisiye değil; Baltimore üzerinden eğitim sistemini, liman işçilerini, siyaseti ve medyayı anlatan dev bir sosyoloji romanı.",
      reply:
        "Her sezonun odağını başka bir kuruma kaydırıp hepsini birbirine bağlaması inanılmaz bir yazarlık.",
    },
    {
      rating: 10,
      content:
        "Omar Little ve Stringer Bell televizyon tarihinin en iyi yazılmış karakterlerinden. Dizi ne iyiyi ne kötüyü basitleştiriyor.",
    },
    {
      rating: 9,
      content:
        "4. sezondaki çocukların hikayesi yürek parçalayıcı. İzlerken elinizde telefon olmadan tam dikkat izlemeniz gerekiyor ama karşılığını fazlasıyla veriyor.",
    },
    {
      rating: 8,
      content:
        "İlk 3-4 bölüm çok fazla sokak argosu ve polis terimi olduğu için biraz ağır ilerliyor ama sabredenler gelmiş geçmiş en gerçekçi diziyi izliyor.",
    },
    {
      rating: 10,
      content:
        "Müzik kullanmadan, ucuz cliffhanger peşinde koşmadan izleyiciyi bu kadar bağlayabilen başka yapım tanımıyorum.",
    },
  ],
  tt3032476: [
    {
      rating: 10,
      content:
        "Bir spin-off dizinin ana dizisiyle yarışabileceğine kimse inanmazdı ama Jimmy McGill'in hikayesi duygusal derinlik olarak Breaking Bad'i bile yer yer geçiyor.",
      reply:
        "Rhea Seehorn'un Kim Wexler performansı da kesinlikle Emmy'yi sonuna kadar hak ediyordu.",
    },
    {
      rating: 10,
      content:
        "Bob Odenkirk komedi kökenli bir oyuncuyken böylesine ağır bir dramı tek başına sırtlamış. Chuck ile olan mahkeme bölümü (Chicanery) başyapıt.",
    },
    {
      rating: 10,
      content:
        "Lalo Salamanca sahneye girdiği andan itibaren nabız hiç düşmüyor. Howard Hamlin'in başına gelenler dizinin en şok edici kırılma noktasıydı.",
      isSpoiler: true,
    },
    {
      rating: 9,
      content:
        "Sabırlı sinematografisi, uzun sessizlikleri ve siyah-beyaz final bölümleriyle tam bir sanat eseri. Acele etmeden sindire sindire izlenmeli.",
    },
    {
      rating: 9,
      content:
        "Mike'ın geçmişini ve Gus Fring'in yeraltı laboratuvarının kuruluşunu görmek Breaking Bad evrenini kusursuz tamamladı.",
    },
    {
      rating: 10,
      content:
        "Finalde Jimmy'nin kendi kimliğine dönüp Kim'in gözlerinin içine baktığı mahkeme sahnesi kusursuz bir vedaydı.",
      isSpoiler: true,
    },
  ],
  tt5753856: [
    {
      rating: 10,
      content:
        "Zaman yolculuğu temasını mantık hatası bırakmadan bu kadar karmaşık ve tutarlı örebilen başka bir bilim kurgu dizisi yok. 3 sezonluk eksiksiz bir bulmaca.",
      reply:
        "İzlerken yanına soyağacı notu çıkarmak gerçekten işe yarıyor, 2. sezonda her şey yerine oturunca hayran kalıyorsun.",
    },
    {
      rating: 9,
      content:
        "Winden kasabasının sürekli yağmurlu, puslu atmosferi ve Ben Frost'un tüyler ürperten müzikleri insanı tamamen içine çekiyor.",
    },
    {
      rating: 10,
      content:
        "Aynı karakterin genç, orta yaşlı ve yaşlı hallerini oynayan oyuncuların benzerliği inanılmaz. Casting başarısı 10 üzerinden 10.",
    },
    {
      rating: 9,
      content:
        "Mikkel'in aslında Jonas'ın babası Michael olduğunu öğrendiğimiz sahnede ağzım açık kalmıştı. İlk sezonun en iyi ters köşesi.",
      isSpoiler: true,
    },
    {
      rating: 8,
      content:
        "3. sezonda paralel evrenler girince takip etmek biraz zorlaşıyor ama final bölümü bütün düğümleri tatmin edici biçimde çözüyor.",
    },
  ],
  tt4574334: [
    {
      rating: 9,
      content:
        "80'ler nostaljisini, synth müziklerini ve çocuk oyuncu kadrosunun samimi enerjisini çok iyi yakalamış. İlk sezonun gizem havası bambaşka.",
      reply:
        "Steve Harrington'ın ilk sezondan itibaren yaşadığı karakter gelişimi dizinin en keyifli sürprizi oldu.",
    },
    {
      rating: 9,
      content:
        "4. sezondaki Vecna hikayesi ve Max'in 'Running Up That Hill' sahnesi televizyon tarihinin en ikonik anlarından biri oldu.",
      isSpoiler: true,
    },
    {
      rating: 8,
      content:
        "Bazen karakter sayısı fazla dağılsa da hem korku hem macera hem arkadaşlık duygusunu dengeli biçimde verebiliyor. Ailece bile keyifle izlenir.",
    },
    {
      rating: 9,
      content:
        "Hawkins kasabasının karanlık alt dünyası (Upside Down) görsel efekt ve ses tasarımı açısından sinema filmi kalitesinde.",
    },
    {
      rating: 8,
      content:
        "Hopper ve Joyce ikilisinin sahneleri her sezon ayrı güzel. Yeni başlayanlar 1. sezonu bir hafta sonunda bitirecektir.",
    },
  ],
  tt1475582: [
    {
      rating: 9,
      content:
        "Benedict Cumberbatch ve Martin Freeman arasındaki kimya tek kelimeyle mükemmel. Modern Londra uyarlaması ekrana mesajların yansıması gibi detaylarla çok yaratıcı.",
      reply:
        "Andrew Scott'ın Moriarty performansı da her sahnede ekranı ele geçiriyor.",
    },
    {
      rating: 10,
      content:
        "Her bölümü 90 dakikalık sinema filmi tadında. 'A Scandal in Belgravia' ve 'The Reichenbach Fall' bölümleri kusursuz gerilim örnekleri.",
    },
    {
      rating: 9,
      content:
        "Sherlock'un zihin sarayı sahneleri ve hızlı çıkarım kurgusu izleyiciyi sürekli uyanık tutuyor. Tek oturuşta izlenecek en zeki polisiyelerden.",
    },
    {
      rating: 8,
      content:
        "4. sezon ilk üç sezon kadar sıkı değildi ama yine de baştan sona çok stil sahibi ve akıcı bir yapım.",
    },
    {
      rating: 9,
      content:
        "Moriarty'nin çatı sahnesindeki ters köşesi hâlâ favori sezon finalim.",
      isSpoiler: true,
    },
  ],
  tt2442560: [
    {
      rating: 9,
      content:
        "Cillian Murphy, Thomas Shelby rolüyle adeta bütünleşmiş. 1920'ler Birmingham'ının dumanlı sokaklarında modern rock müziklerinin kullanılması harika bir kontrast yaratıyor.",
      reply:
        "Tom Hardy'nin Alfie Solomons olarak girdiği her sahne de ayrı bir şölen.",
    },
    {
      rating: 9,
      content:
        "Kostümler, şapkalar, ağır çekim yürüyüşler ve aile içi sadakat çatışmalarıyla karizması en yüksek dönem dizisi.",
    },
    {
      rating: 8,
      content:
        "Her sezon 6 bölüm olduğu için hiç uzatmadan direkt aksiyona ve stratejiye giriyor. Polina ve Arthur karakterleri de çok güçlü.",
    },
    {
      rating: 9,
      content:
        "Helen McCrory'nin Polly Gray performansı dizinin ruhuydu. Son sezonlarda yokluğu derinden hissediliyor.",
    },
    {
      rating: 9,
      content:
        "2. sezon finalinde Tommy'nin mezar başında kurtulduğu an nefesimi tutmuştum.",
      isSpoiler: true,
    },
  ],
  tt2356777: [
    {
      rating: 10,
      content:
        "1. sezon tek başına televizyon tarihinin en iyi 8 saatlik polisiyesi. Matthew McConaughey'nin Rust Cohle monologları ve Woody Harrelson ile çatışması kusursuz.",
      reply:
        "4. bölümdeki kesintisiz 6 dakikalık tek plan baskın sahnesi sinema dersi gibiydi.",
    },
    {
      rating: 9,
      content:
        "Louisiana'nın nemli, tekinsiz güney gotiği atmosferi insanın üstüne siniyor. Sadece katilin kim olduğu değil, zamanın ve inancın sorgulanması çok etkileyici.",
    },
    {
      rating: 8,
      content:
        "Antoloji formatı güzel; 1. sezon zirve, 3. sezonda Mahershala Ali'nin performansı çok güçlü, 2. sezon biraz daha karmaşık ama yine de izlenebilir.",
    },
    {
      rating: 10,
      content:
        "Carcosa labirentindeki final yüzleşmesinde gerilim tavan yapıyor. İlk sezonu bitirdikten sonra uzun süre etkisinde kaldım.",
      isSpoiler: true,
    },
  ],
  tt0108778: [
    {
      rating: 9,
      content:
        "Morali bozuk olduğunda rastgele bir bölüm açıp yüzünü güldüren, dünyanın en rahatlatıcı komedi dizisi. 6 arkadaşın uyumu bir daha zor yakalanır.",
      reply:
        "Chandler Bing'in iğneleyici esprileri ve Joey ile olan dostluğu dizinin kalbi gerçekten.",
    },
    {
      rating: 9,
      content:
        "10 sezon boyunca neredeyse hiç düşmeyen bir tempo. Şükran Günü bölümlerinin her biri ayrı efsane.",
    },
    {
      rating: 8,
      content:
        "Bazı espriler 90'lar dönemine ait kalsa da sıcaklık ve arkadaşlık hissi zamansız. Yemek yerken ya da gece yatmadan açmalık klasik.",
    },
    {
      rating: 10,
      content:
        "Rachel'ın uçaktan inip Ross'un kapısında belirdiği final sahnesi hâlâ her izlediğimde gözlerimi dolduruyor.",
      isSpoiler: true,
    },
  ],
  tt0386676: [
    {
      rating: 10,
      content:
        "İlk sezonun utandırıcı mizahına alıştıktan sonra bağımlılık yapıyor. Steve Carell'ın Michael Scott performansı komedi tarihinin en iyi karakterlerinden.",
      reply:
        "Dwight Schrute'un yangın tatbikatı açılış sahnesini her yıl tekrar açıp gülüyorum.",
    },
    {
      rating: 9,
      content:
        "Jim'in kameraya o tek bakışı bile koca bir sahneyi anlatıyor. Ofis hayatını hem çok absürt hem de garip biçimde duygusal anlatmayı başarmış.",
    },
    {
      rating: 9,
      content:
        "Jim ve Pam'in yavaş yavaş gelişen hikayesi çoğu romantik filmden daha gerçek ve samimi.",
    },
    {
      rating: 8,
      content:
        "Michael diziden ayrıldıktan sonraki son iki sezon biraz düşse de final bölümü çok duygusal ve tatmin edici bitiyor.",
      isSpoiler: true,
    },
  ],
  tt1190634: [
    {
      rating: 9,
      content:
        "Süper kahraman klişelerini paramparça eden, keskin bir medya ve kapitalizm hicvi. Antony Starr, Homelander rolünde tek bir gülümsemeyle bile insanı korkutuyor.",
      reply:
        "Karl Urban'ın Billy Butcher karakteri ve aksanı da diziye müthiş bir enerji katıyor.",
    },
    {
      rating: 9,
      content:
        "Sert ve sınır tanımayan sahneleri herkese göre değil ama siyasi taşlamaları ve temposuyla diğer tüm süper kahraman işlerinden ayrılıyor.",
    },
    {
      rating: 8,
      content:
        "Homelander'ın sahneye girdiği her an 'şimdi kime ne yapacak' diye diken üstünde izliyorum. Gerilim dozu müthiş.",
    },
    {
      rating: 8,
      content:
        "3. sezondaki Herogasm ve Soldier Boy bölümleri aksiyon olarak zirveydi. Final sezonunu sabırsızlıkla bekliyorum.",
      isSpoiler: true,
    },
  ],
  tt3581920: [
    {
      rating: 9,
      content:
        "Bir video oyunu uyarlamasının nasıl yapılması gerektiğini bütün sektöre gösterdi. Pedro Pascal ve Bella Ramsey'nin baba-kız kimyası çok doğal.",
      reply:
        "3. bölümdeki Bill ve Frank hikayesi tek başına kısa film ödülü alabilecek kadar dokunaklıydı.",
    },
    {
      rating: 9,
      content:
        "Kıyamet sonrası dünyada enfekte yaratıklardan çok insanların hayatta kalma refleksine odaklanması diziyi çok olgun kılmış.",
    },
    {
      rating: 8,
      content:
        "Oyunu oynayanlar için birebir replikler ve mekan detayları çok güzel bir jest olmuş. Gustavo Santaolalla'nın gitar melodisi tüyleri diken diken ediyor.",
    },
    {
      rating: 9,
      content:
        "1. sezon finalinde Joel'un hastanedeki kararı ahlaki açıdan izleyiciyi ikiye bölen müthiş bir ikilem yaratıyor.",
      isSpoiler: true,
    },
  ],
  tt11280740: [
    {
      rating: 10,
      content:
        "Son yılların en özgün bilim kurgu fikri: iş hafızası ile özel hayat hafızasının ayrılması. Beyaz koridorları, retro bilgisayarları ve simetrik kadrajlarıyla görsel bir şölen.",
      reply:
        "Ben Stiller'ın yönetmenliği bu kadar soğuk ama bir o kadar da gergin kurabilmesi beni çok şaşırttı.",
    },
    {
      rating: 9,
      content:
        "Kurumsal şirket kültürünü bu kadar ince bir kara mizahla eleştirirken aynı anda nabız yükselten bir gizem kurmak büyük başarı.",
    },
    {
      rating: 10,
      content:
        "1. sezon final bölümü hayatımda izlediğim en stresli 40 dakikaydı; 'She's alive!' diye bağırdığı an ekran başında donup kaldım.",
      isSpoiler: true,
    },
    {
      rating: 9,
      content:
        "Adam Scott, John Turturro ve Patricia Arquette kadrosu kusursuz. İlk iki bölüm sabredin, sonrası su gibi akıyor.",
    },
  ],
  tt7660850: [
    {
      rating: 10,
      content:
        "Diyalog yazarlığı açısından son on yılın açık ara en keskin dizisi. Milyarder bir ailenin güç kavgasını hem trajedi hem de iğneleyici kara komedi olarak izliyoruz.",
      reply:
        "Nicholas Britell'in piyano ve yaylı teması jenerik başlar başlamaz atmosfere sokuyor.",
    },
    {
      rating: 9,
      content:
        "Logan Roy odaya girdiği an herkesin duruşu değişiyor. Brian Cox, Jeremy Strong ve Kieran Culkin her sahnede birbirinden rol çalıyor.",
    },
    {
      rating: 10,
      content:
        "4. sezondaki düğün ve uçak bölümü ('Connor's Wedding') televizyon tarihinin en gerçekçi şok anlarından biri olarak tarihe geçti.",
      isSpoiler: true,
    },
    {
      rating: 9,
      content:
        "Sevilecek tek bir 'iyi' karakter yok ama hepsi o kadar insani zaaflarla yazılmış ki gözünü alamıyorsun. Tam zamanında, 4 sezonda zirvede bitti.",
    },
  ],
  tt10048342: [
    {
      rating: 9,
      content:
        "Satranç kurallarını hiç bilmeyen birini bile ekrana kilitlemeyi başaran şahane bir mini dizi. Anya Taylor-Joy her bakışıyla sahneyi dolduruyor.",
      reply:
        "60'ların kostümleri, otel odaları ve tavanda canlanan satranç taşları görsel olarak çok zarifti.",
    },
    {
      rating: 9,
      content:
        "Deha ile yalnızlık arasındaki ince çizgiyi ve bağımlılık mücadelesini ajitasyona kaçmadan anlatıyor. 7 bölümde biten eksiksiz bir hikaye.",
    },
    {
      rating: 8,
      content:
        "Moskova'daki final maçında Borgov'a karşı kurduğu oyun ve sonrasında parkta yaşlılarla satranç oynamaya oturması çok sıcak bir kapanıştı.",
      isSpoiler: true,
    },
  ],
  tt10919420: [
    {
      rating: 8,
      content:
        "Çocuk oyunlarını ölümcül bir hayatta kalma mücadelesine dönüştüren fikri ve renkli ama tekinsiz sanat yönetimiyle bir gecede bitiriliyor.",
      reply:
        "6. bölümdeki bilye oyunu duygusal olarak dizinin en ağır ve en iyi bölümüydü.",
    },
    {
      rating: 8,
      content:
        "Borç batağındaki insanların çaresizliğini sert bir sınıf eleştirisine dönüştürüyor. Özellikle 1. sezon temposu muazzam.",
    },
    {
      rating: 7,
      content:
        "Yaşlı adamın oyunun arkasındaki isim çıkması iyi bir ters köşeydi ama ilk sezondaki gizem devam sezonlarında biraz azaldı.",
      isSpoiler: true,
    },
  ],
  tt2802850: [
    {
      rating: 9,
      content:
        "Coen Kardeşler'in kara mizah ruhunu ekrana kusursuz taşımış. 1. sezonda Billy Bob Thornton'ın Lorne Malvo karakteri tek kelimeyle efsane.",
      reply:
        "2. sezon da en az ilki kadar iyi; karlı Minnesota atmosferi her sezon bambaşka bir suç hikayesi sunuyor.",
    },
    {
      rating: 9,
      content:
        "Her sezon bağımsız bir hikaye olduğu için sıkılma şansı yok. Sıradan insanların küçük bir hatayla nasıl büyük felaketlere sürüklendiğini harika işliyor.",
    },
    {
      rating: 8,
      content:
        "Martin Freeman'ın ezik sigortacı Lester'dan soğukkanlı bir manipülatöre dönüşümü çok etkileyiciydi.",
      isSpoiler: true,
    },
  ],
  tt2085059: [
    {
      rating: 9,
      content:
        "Teknolojinin insan psikolojisi ve toplum üzerindeki karanlık etkilerini her bölüm başka bir kısa film gibi anlatıyor. 'White Christmas' ve 'San Junipero' başyapıt.",
      reply:
        "'Shut Up and Dance' bölümünün finalinde yaşadığım şoku hâlâ unutamıyorum.",
    },
    {
      rating: 8,
      content:
        "Bölümler bağımsız olduğu için ruh haline göre seçip izlemek çok keyifli. İlk sezonlardaki İngiliz kara mizahı çok keskin.",
    },
    {
      rating: 8,
      content:
        "Sosyal medya puanlamasını anlatan 'Nosedive' bölümü bugün neredeyse gerçeğe dönüştü. Düşündüren bilim kurgu sevenler kaçırmasın.",
    },
  ],
  tt11126994: [
    {
      rating: 10,
      content:
        "Oyunu hiç bilmeden başladım ve sanat yönetimine hayran kaldım. Her karesi yağlı boya tablo gibi; animasyon tarihinde yeni bir standart belirledi.",
      reply:
        "Vi ve Jinx'in kardeşlik trajedisi çoğu canlı çekim dram dizisinden daha vurucu yazılmış.",
    },
    {
      rating: 9,
      content:
        "Piltover ve Zaun arasındaki sınıf çatışması, müzik seçimleri ve aksiyon koreografisi tek kelimeyle kusursuz. İki sezonda tadında bitiyor.",
    },
    {
      rating: 9,
      content:
        "1. sezonun 3. bölüm finali boğazımı düğümledi, o andan itibaren artık sıradan bir animasyon izlemediğimi anladım.",
      isSpoiler: true,
    },
  ],
  tt12637874: [
    {
      rating: 9,
      content:
        "Retro-fütüristik 50'ler estetiğiyle kıyamet sonrası kara mizahı çok iyi harmanlamış. Walton Goggins'in Ghoul karakteri tek başına ekranı domine ediyor.",
      reply:
        "Ella Purnell'in saf sığınak sakini Lucy'nin dış dünyayla çarpışması da çok eğlenceli işlenmiş.",
    },
    {
      rating: 8,
      content:
        "Oyun evrenine hakim olmayanlar için bile akıcı, tempolu ve sürprizli bir bilim kurgu macerası. Prodüksiyon kalitesi çok yüksek.",
    },
    {
      rating: 9,
      content:
        "Sezon finalinde Vault-Tec'in gerçek amacının ortaya çıktığı toplantı sahnesi harika bir kırılma noktasıydı.",
      isSpoiler: true,
    },
  ],
  tt2788316: [
    {
      rating: 9,
      content:
        "1600'lerin feodal Japonya'sını görkemli kostümler, sakin ama ölümcül bir diplomasi savaşı ve müthiş bir sanat yönetimiyle ekrana taşıyor.",
      reply:
        "Hiroyuki Sanada (Toranaga) ve Anna Sawai (Mariko) oyunculuklarıyla tüm ödülleri sonuna kadar hak etti.",
    },
    {
      rating: 9,
      content:
        "Savaş sahnesinden çok bakışların, protokollerin ve satranç hamlelerinin gerilim yarattığı son derece olgun bir dönem dramı.",
    },
    {
      rating: 9,
      content:
        "Mariko'nun Osaka kalesindeki cesur duruşu ve fedakarlığı dizinin duygusal zirvesiydi.",
      isSpoiler: true,
    },
  ],
  tt31806037: [
    {
      rating: 9,
      content:
        "Her bölümün tek kesintisiz planda çekilmesi sadece teknik bir şov değil, karakterlerin çaresizliğini doğrudan seyircinin omuzlarına yüklüyor.",
      reply:
        "3. bölümdeki psikolog görüşmesi neredeyse tiyatro sahnesi gibiydi; genç oyuncunun performansı inanılmaz.",
    },
    {
      rating: 9,
      content:
        "Stephen Graham'ın baba rolündeki yıkımı iç parçalayıcı. Ergenlik, sosyal medya kültürü ve ebeveynlik üzerine çok sert ama gerekli bir 4 bölümlük mini dizi.",
    },
    {
      rating: 8,
      content:
        "Kısa sürede bitiyor ama finalde babanın odada tek başına kaldığı sahne günlerce insanın aklından çıkmıyor.",
      isSpoiler: true,
    },
  ],
  tt7920978: [
    {
      rating: 10,
      content:
        "Haluk Bilginer'in Uluslararası Emmy kazanan Agâh Beyoğlu performansı Türk dizi tarihinin tartışmasız zirvelerinden. Onur Saylak'ın rejisi ve Hakan Günday'ın kalemi kusursuz buluşmuş.",
      reply:
        "Müzikler, kurgu ve Cansu Dere ile kurulan o kedi-fare gerilimi uluslararası kalitede gerçekten.",
    },
    {
      rating: 9,
      content:
        "Alzheimer teşhisiyle birlikte vicdan ve adalet kavramlarını sorgulatan çok özgün bir polisiye. 12 bölüm boyunca temposunu hiç kaybetmiyor.",
    },
    {
      rating: 10,
      content:
        "Kambura kasabasının sırrı ve Nevra'nın geçmişiyle Agâh'ın bağlantısı ortaya çıktığında tüylerim diken diken oldu.",
      isSpoiler: true,
    },
    {
      rating: 9,
      content:
        "Türk yapımı dijital diziler arasında çıtayı en yükseğe koyan iş. Her bölüm sinema filmi titizliğinde çekilmiş.",
    },
    {
      rating: 9,
      content:
        "Agâh'ın kediyle konuştuğu ve kendi hafızasına notlar bıraktığı sahneler hem hüzünlü hem de çok zekice yazılmış.",
    },
  ],
  tt13675832: [
    {
      rating: 10,
      content:
        "Yılmaz, İlkkan ve Ersoy'un en sıradan günlük olayları felakete çevirme becerisi müthiş. Feyyaz Yiğit ve Aziz Kedi Türkiye'nin en özgün absürt komedi dilini kurdu.",
      reply:
        "'Kokariç', 'Erasmusla Gelen Yamyam' ve 'Büyücü' bölümlerini kaç kere izledim bilmiyorum, hâlâ kahkaha atıyorum.",
    },
    {
      rating: 9,
      content:
        "Bölümler bağımsız ve 35-45 dakika olduğu için ne zaman kafa dağıtmak istesem açıyorum. Kıvanç Kılınç'ın İlkkan karakteri tek başına efsane.",
    },
    {
      rating: 9,
      content:
        "Diyalogların doğallığı ve tartışmaların bir anda felsefi boyuta tırmanması çok gerçekçi. Her sezonda en az birkaç kült bölüm çıkarıyor.",
    },
    {
      rating: 8,
      content:
        "Bazı bölümler çok deneysel kalsa da genel kalitesi ve kendine has mizahıyla son yılların en iyi yerli komedisi.",
    },
  ],
  tt1831164: [
    {
      rating: 10,
      content:
        "Bir sahnede kahkahadan ağlatıp hemen sonraki sahnede insanın boğazını düğümleyebilen başka bir Türk dizisi yok. Kireçburnu sahili ve İsmail Abi hafızamıza kazındı.",
      reply:
        "'O gemi bir gün gelecek' repliği ve Erdal Bakkal'ın çay muhabbetleri hâlâ ilk günkü kadar sıcak.",
    },
    {
      rating: 9,
      content:
        "Ali Atay, Serkan Keskin, Ahmet Mümtaz Taylan ve Cengiz Bozkurt kadrosu bir daha kolay kolay bir araya gelmez. Burak Aksak'ın kalemi eşsiz.",
    },
    {
      rating: 9,
      content:
        "Absürt mizahın altına gizlenen o derin yalnızlık ve mahalle sıcaklığı diziyi yıllar geçse de eskimeyen bir klasiğe dönüştürdü.",
    },
    {
      rating: 10,
      content:
        "Leyla'nın gidişi ve Mecnun'un hastane koridorundaki o sessiz çöküşü Türk televizyonunun en vurucu sahnelerinden.",
      isSpoiler: true,
    },
  ],
  tt1795096: [
    {
      rating: 10,
      content:
        "Ankara'nın gri sokaklarını, soğuğunu ve bürokrasisini bu kadar sahici anlatan başka bir polisiye çekilmedi. Erdal Beşikçioğlu, Behzat Amir rolüyle ölümsüzleşti.",
      reply:
        "Harun, Hayalet ve Akbaba'nın cinayet bürodaki muhabbetleri ile Pilli Bebek müzikleri muazzam bir ruh katıyor.",
    },
    {
      rating: 9,
      content:
        "Süslü polisiyeler gibi değil; kusurlu, öfkeli ama vicdanlı karakterleriyle çok gerçek. Ercüment Çözer ve Memduh Başgan sahneleri gerilimi hep diri tutuyor.",
    },
    {
      rating: 9,
      content:
        "Berna'nın ölümünün arkasındaki sır çözüldüğünde dizinin bütün duygusal yükü insanın üstüne çöküyor.",
      isSpoiler: true,
    },
    {
      rating: 9,
      content:
        "Emrah Serbes'in dünyasını ekrana müthiş taşıdılar. Yerli polisiye seven herkesin mutlaka izlemesi gereken bir başyapıt.",
    },
  ],
  tt1534360: [
    {
      rating: 9,
      content:
        "Monte Kristo Kontu uyarlamasını İstanbul'a bu kadar ustaca uyarlamak büyük iş. Tuncel Kurtiz'in Ramiz Dayı karakteri ve ses tonu başlı başına bir efsane.",
      reply:
        "Toygar Işıklı'nın müzikleri de her ihaneti ve yüzleşmeyi unutulmaz kılmış.",
    },
    {
      rating: 9,
      content:
        "Kenan İmirzalıoğlu ve Cansu Dere'nin yanında Yiğit Özşener (Cengiz) ile Barış Falay (Kerpeten Ali) müthiş oyunculuklar çıkarıyor. İlk sezon kurgusu çok zekice.",
    },
    {
      rating: 8,
      content:
        "İki sezonda hikayeyi sündürmeden bitirmesi büyük artı. Tren sahnesindeki final yıllardır hâlâ konuşuluyor.",
      isSpoiler: true,
    },
  ],
  tt6478318: [
    {
      rating: 9,
      content:
        "8 bölümde Türkiye'nin ilk dijital platform başyapıtlarından biri. Haluk Bilginer, Ali Atay, Okan Yalabık ve Nur Sürer tek kelimeyle devleşmiş.",
      reply:
        "Berkun Oya'nın tiyatro kökenli diyalog yazarlığı her masada gerilimi tırmandırıyor.",
    },
    {
      rating: 9,
      content:
        "Sakin bir kasabada aile sırlarının yavaş yavaş dökülüşü insanı koltuğa çiviliyor. Ne fazla uzun ne acele; tam bir hafta sonu mini dizisi.",
    },
    {
      rating: 9,
      content:
        "O gece evde gerçekten ne olduğunun parça parça açığa çıktığı 7. ve 8. bölümler nefes kesiciydi.",
      isSpoiler: true,
    },
  ],
  tt0421384: [
    {
      rating: 9,
      content:
        "İlk 97 bölüm Türkiye'nin yakın tarihine, derin devlet ve yeraltı dengelerine dair eşi benzeri olmayan bir kült yapım. Osman Sınav döneminin atmosferi bambaşka.",
      reply:
        "Süleyman Çakır, Mehmet Karahanlı ve Kılıç karakterlerinin konseylerdeki diyalogları hâlâ ezbere biliniyor.",
    },
    {
      rating: 9,
      content:
        "Gökhan Kırdar'ın müzikleri ve karakter derinliğiyle döneminin çok ötesinde bir suç dramasıydı.",
    },
    {
      rating: 8,
      content:
        "Çakır'ın vurulduğu bölüm Türk televizyon tarihinin en çok konuşulan anlarından biri olmuştu.",
      isSpoiler: true,
    },
  ],
  tt13317582: [
    {
      rating: 9,
      content:
        "1950'ler İstanbul'unun Beyoğlu ve İstiklal atmosferini kostüm, dekor ve müzik açısından büyüleyici bir özenle kurmuş. Gökçe Bahadır ve Barış Arduç çok uyumlu.",
      reply:
        "Salih Bademci'nin Selim Songür performansı da tek başına sahne ışıklarını üzerine çekiyor.",
    },
    {
      rating: 8,
      content:
        "Anne-kız hikayesini dönemin toplumsal kırılmalarıyla zarifçe birleştiriyor. Görsel kalitesi ve oyunculuklarıyla çok özel bir yerli dönem dizisi.",
    },
    {
      rating: 9,
      content:
        "6-7 Eylül olaylarının işlendiği bölüm oldukça cesur ve duygusal açıdan çok etkileyiciydi.",
      isSpoiler: true,
    },
  ],
};

function hashSeed(input: string): number {
  const digest = crypto.createHash("sha256").update(input).digest();
  return digest.readUInt32BE(0);
}

function makeRng(seed: number) {
  let state = seed >>> 0 || 1;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function pick<T>(arr: T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)]!;
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

function targetReviewCount(imdbRating: number, imdbVotes: number, rng: () => number): number {
  if (imdbRating >= 8.8 && imdbVotes >= 200_000) return 7 + Math.floor(rng() * 4); // 7-10
  if (imdbRating >= 8.4 && imdbVotes >= 50_000) return 6 + Math.floor(rng() * 3); // 6-8
  if (imdbRating >= 7.8) return 4 + Math.floor(rng() * 4); // 4-7
  if (imdbRating >= 7.0) return 3 + Math.floor(rng() * 3); // 3-5
  return 2 + Math.floor(rng() * 3); // 2-4
}

interface SeriesMeta {
  id: number;
  imdbId: string | null;
  title: string;
  originalTitle: string;
  mediaType: string;
  releaseYear: number;
  endYear: number | null;
  seasonsCount: number | null;
  episodesCount: number | null;
  runtime: number;
  director: string;
  genres: string[];
  providers: string[];
  cast: CastMember[];
  imdbRating: number;
  imdbVotes: number;
}

function buildUniqueSeriesComments(
  series: SeriesMeta,
  count: number,
  rng: () => number
): HandcraftedReview[] {
  const isMini = series.mediaType === "MINI_SERIES";
  const isEnded = series.endYear !== null;
  const primaryGenre = (series.genres[0] || "Dram").toLowerCase();
  const secondGenre = series.genres[1]?.toLowerCase() ?? "";
  const genrePair = secondGenre ? `${primaryGenre} ve ${secondGenre}` : primaryGenre;
  const seasons = series.seasonsCount ?? (isMini ? 1 : 2);
  const episodes = series.episodesCount ?? seasons * 8;
  const leadActor = series.cast[0]?.name ?? "";
  const leadChar = series.cast[0]?.character ?? "";
  const secondActor = series.cast[1]?.name ?? "";
  const platform = series.providers[0] ?? "";
  const hasDirector =
    Boolean(series.director) &&
    series.director !== "IMDb Kayıtlı" &&
    series.director !== "Bilinmiyor";

  const baseRating = Math.round(series.imdbRating);
  const clampRating = (r: number) => Math.max(4, Math.min(10, r));

  // Havuzdaki her cümle benzersiz şablon ailesinden üretilir; aynı dizide asla tekrar etmez.
  const positiveCandidates: HandcraftedReview[] = [
    {
      rating: clampRating(baseRating + (rng() > 0.5 ? 1 : 0)),
      content: isMini
        ? `${series.title}, tek sezonda anlatmak istediğini uzatmadan, sade ama çok vurucu bir dille tamamlayan harika bir mini dizi. ${episodes} bölüm su gibi akıyor.`
        : `${series.title}, ${seasons} sezon boyunca kurduğu ${genrePair} atmosferini hiç bozmadan sürdürmeyi başarıyor. Özellikle karakter gelişimi çok özenli yazılmış.`,
      reply:
        "Katılıyorum, ilk birkaç bölümden sonra karakterlere iyice ısınınca bırakması imkansız oluyor.",
    },
    {
      rating: clampRating(baseRating),
      content: isEnded
        ? `${series.releaseYear}–${series.endYear} arasında yayınlanan ${series.title} finalini tatmin edici biçimde bağlayan nadir yapımlardan. Yarım kalma derdi olmadan gönül rahatlığıyla başlanabilir.`
        : `${series.releaseYear} çıkışlı ${series.title} ilk sezonundan beri temposunu koruyan çok güçlü bir ${primaryGenre} işi. Yeni sezonunu merakla bekliyorum.`,
    },
    {
      rating: clampRating(baseRating + (rng() > 0.65 ? 1 : 0)),
      content: leadActor
        ? `${leadActor}${leadChar ? ` (${leadChar})` : ""} performansı tek başına diziyi bir üst seviyeye taşımış.${secondActor ? ` ${secondActor} ile olan karşılıklı sahneleri de çok doğal.` : " Kadro seçimi gerçekten çok isabetli."}`
        : `${series.title} kadrosundaki oyuncular rollerine o kadar yakışmış ki izlerken hiç yapaylık hissetmiyorsunuz. Diyalogların doğallığı büyük artı.`,
      reply: leadActor
        ? `${leadActor} gerçekten her sahnede dikkatleri üzerine çekiyor, çok iyi bir casting olmuş.`
        : "Yan karakterlerin bile kendine ait küçük hikayelerinin olması diziyi çok zenginleştirmiş.",
    },
    {
      rating: clampRating(baseRating),
      content: platform
        ? `${platform} kataloğunda gezinirken denk gelip şans verdim, beklediğimden çok daha sürükleyici çıktı. ${series.title}, ${genrePair} sevenleri fazlasıyla tatmin edecektir.`
        : `İzleme listemde uzun süredir bekliyordu, sonunda başladım ve keşke daha önce izleseymişim dedim. ${series.title} ses tasarımı ve görüntü yönetmenliğiyle sinema filmi kalitesinde.`,
    },
    {
      rating: clampRating(baseRating),
      content: hasDirector
        ? `${series.director} imzası anlatım dilinde hemen hissediliyor. ${series.title}, klasik ${primaryGenre} klişelerine düşmeden kendi ritmini kurmayı başarmış.`
        : `${series.title} bölüm sonlarını öyle ustaca bağlıyor ki 'bir bölüm daha' derken geceyi sabah ediyorsunuz. Kurgu temposu çok dengeli.`,
    },
    {
      rating: clampRating(baseRating + (series.imdbRating >= 8.3 ? 1 : 0)),
      content: `Bölüm sürelerinin ortalama ${series.runtime} dakika olması izlemeyi çok akıcı kılıyor. ${series.title}, hem müzik seçimi hem mekan kullanımıyla kolay kolay akıldan çıkmayan bir iş.`,
      reply:
        "Müzikler sahnenin duygusunu hiç abartmadan tam dozunda yükseltmiş, ben de çok beğendim.",
    },
    {
      rating: clampRating(baseRating),
      content: `${series.releaseYear} yılının öne çıkan ${primaryGenre} dizilerinden biri olan ${series.title}, sakin başlayıp sezon ortasında vites yükselten yapısıyla bana çok hitap etti.`,
    },
    {
      rating: clampRating(baseRating - 1),
      content: `İlk iki bölümde dünyaya alışmak biraz sabır istiyor ama karakterlerin motivasyonları netleşince ${series.title} tamamen içine çekiyor. Acele etmeden sindire sindire izlemek lazım.`,
      reply:
        "Bence de 3. bölümden sonra hikaye gerçek kimliğini buluyor, ilk bölümde bırakanlar çok şey kaçırır.",
    },
    {
      rating: clampRating(baseRating - 1),
      content: isMini
        ? `Hafta sonu tek oturuşta bitirmek için ideal bir mini dizi. Ara ara temposu yavaşlasa da ${series.title} atmosferi ve final duygusuyla puanını hak ediyor.`
        : `Bazı yan hikayeler biraz uzamış gibi gelse de ${series.title} ana çatışmasını çok güçlü kuruyor. Özellikle sezon finallerindeki gerilim dozu harika.`,
    },
    {
      rating: clampRating(baseRating - 2),
      content: `Çok yüksek beklentiyle başladım; kusursuz değil ama ${genrePair} türünde eli yüzü düzgün, özenli bir yapım arayanlar ${series.title} için vakit ayırabilir.`,
    },
  ];

  const spoilerCandidates: HandcraftedReview[] = [
    {
      rating: clampRating(baseRating + (series.imdbRating >= 8.2 ? 1 : 0)),
      content: isMini
        ? `Final bölümünde tüm parçaların birleştiği yüzleşme sahnesi beni tamamen ters köşe yaptı. ${series.title} son 15 dakikasında bütün hikayeye bambaşka bir anlam yüklüyor.`
        : `Sezon finalindeki beklenmedik kırılma anı dizinin bütün dengelerini altüst etti. ${series.title} bu cesur senaryo hamlesiyle sıradan yapımlardan ayrıldığını kanıtladı.`,
      isSpoiler: true,
      reply:
        "O sahneyi izlediğimde ben de birkaç saniye durdurup geri sarmak zorunda kaldım, harika yazılmıştı.",
    },
    {
      rating: clampRating(baseRating),
      content: leadChar
        ? `${leadChar} karakterinin hikayenin dönüm noktasında aldığı o zor karar dizinin en çarpıcı anıydı. İlk bölümdeki ufak detayın finalde yeniden karşımıza çıkması çok zekice.`
        : `Hikayenin başından beri güvenilen karakterin aslında bambaşka bir ajandası olduğunun ortaya çıkması müthiş bir ters köşeydi. Tekrar izleyince ipuçları net görülüyor.`,
      isSpoiler: true,
    },
  ];

  const shuffledPositive = shuffle(positiveCandidates, rng);
  const picked: HandcraftedReview[] = [];

  // 4+ yorumlu dizilerde 1 adet gerçek spoiler yorumu ekle
  const includeSpoiler = count >= 4;
  const posCount = includeSpoiler ? count - 1 : count;

  for (let i = 0; i < Math.min(posCount, shuffledPositive.length); i++) {
    const item = { ...shuffledPositive[i]! };
    // Yanıtları her yorumda değil, ~%35 olasılıkla bırak ki doğal görünsün
    if (item.reply && rng() > 0.42) {
      delete item.reply;
    }
    picked.push(item);
  }

  if (includeSpoiler) {
    const sp = { ...pick(spoilerCandidates, rng) };
    if (sp.reply && rng() > 0.45) {
      delete sp.reply;
    }
    picked.push(sp);
  }

  return picked;
}

async function main() {
  console.log("🚀 Tüm diziler için gerçekçi, benzersiz ve yanıtlı Türkçe yorumlar oluşturuluyor...");

  const users = await prisma.user.findMany({
    select: { id: true, username: true },
    orderBy: { createdAt: "asc" },
  });
  if (users.length < 5) {
    throw new Error("Yeterli topluluk kullanıcısı bulunamadı.");
  }

  const allSeriesRows = await prisma.movieCache.findMany({
    where: { mediaType: { in: ["SERIES", "MINI_SERIES"] } },
    orderBy: [{ imdbVotes: "desc" }, { imdbRating: "desc" }],
  });

  console.log(`📺 Toplam ${allSeriesRows.length} dizi / mini dizi işlenecek.`);

  // Yalnızca dizilerdeki sentetik/seed yorumlarını temizle (gerçek kullanıcı yorumlarına dokunma)
  const seriesIds = allSeriesRows.map((s) => s.id);
  const deleted = await prisma.comment.deleteMany({
    where: {
      movieId: { in: seriesIds },
      OR: [
        { id: { startsWith: "cm_series_" } },
        { id: { startsWith: "cm_srev_" } },
        { id: { startsWith: "cm_rev_" } },
        { id: { startsWith: "cm_demo_" } },
      ],
    },
  });
  console.log(`🧹 ${deleted.count} eski sentetik dizi yorumu temizlendi.`);

  const now = Date.now();
  const rootBatch: Array<{
    id: string;
    movieId: number;
    userId: string;
    parentId: null;
    rating: number;
    content: string;
    isSpoiler: boolean;
    upvotesCount: number;
    createdAt: Date;
  }> = [];

  const replyBatch: Array<{
    id: string;
    movieId: number;
    userId: string;
    parentId: string;
    rating: null;
    content: string;
    isSpoiler: boolean;
    upvotesCount: number;
    createdAt: Date;
  }> = [];

  let handcraftedMatched = 0;

  for (const row of allSeriesRows) {
    const rng = makeRng(hashSeed(`series-v2-${row.id}-${row.imdbId ?? ""}`));
    const meta: SeriesMeta = {
      id: row.id,
      imdbId: row.imdbId,
      title: row.title,
      originalTitle: row.originalTitle,
      mediaType: row.mediaType,
      releaseYear: row.releaseYear,
      endYear: row.endYear,
      seasonsCount: row.seasonsCount,
      episodesCount: row.episodesCount,
      runtime: row.runtime || 45,
      director: row.director,
      genres: safeJsonParse<string[]>(row.genresJson, ["Dram"]),
      providers: safeJsonParse<string[]>(row.providersJson, []),
      cast: safeJsonParse<CastMember[]>(row.castJson, []),
      imdbRating: row.imdbRating,
      imdbVotes: row.imdbVotes,
    };

    const handcrafted = row.imdbId ? HANDCRAFTED_SERIES_REVIEWS[row.imdbId] : undefined;
    let reviews: HandcraftedReview[];
    if (handcrafted && handcrafted.length > 0) {
      handcraftedMatched += 1;
      reviews = handcrafted;
    } else {
      const count = targetReviewCount(meta.imdbRating, meta.imdbVotes, rng);
      reviews = buildUniqueSeriesComments(meta, count, rng);
    }

    const pickedUsers = shuffle(users, rng);

    reviews.forEach((rev, idx) => {
      const author = pickedUsers[idx % pickedUsers.length]!;
      const commentId = `cm_srev_${row.id}_${idx}`;
      const daysAgo = Math.floor(rng() * 175) + 1;
      const createdAt = new Date(now - daysAgo * 86_400_000 - Math.floor(rng() * 43_200_000));
      const popBoost = row.imdbVotes >= 100_000 ? 18 : row.imdbVotes >= 20_000 ? 8 : 3;
      const upvotesCount = Math.floor(rng() * (popBoost + 6)) + (idx === 0 ? 4 : 0);

      rootBatch.push({
        id: commentId,
        movieId: row.id,
        userId: author.id,
        parentId: null,
        rating: rev.rating,
        content: rev.content,
        isSpoiler: Boolean(rev.isSpoiler),
        upvotesCount,
        createdAt,
      });

      if (rev.reply) {
        const replier = pickedUsers[(idx + 7) % pickedUsers.length]!;
        const replyDate = new Date(
          Math.min(now - 3_600_000, createdAt.getTime() + (2 + Math.floor(rng() * 48)) * 3_600_000)
        );
        replyBatch.push({
          id: `${commentId}_r1`,
          movieId: row.id,
          userId: replier.id,
          parentId: commentId,
          rating: null,
          content: rev.reply,
          isSpoiler: false,
          upvotesCount: Math.floor(rng() * 9) + 1,
          createdAt: replyDate,
        });
      }
    });
  }

  // Toplu ekleme (önce root yorumlar, sonra yanıtlar)
  const CHUNK = 500;
  for (let i = 0; i < rootBatch.length; i += CHUNK) {
    await prisma.comment.createMany({ data: rootBatch.slice(i, i + CHUNK) });
  }
  for (let i = 0; i < replyBatch.length; i += CHUNK) {
    await prisma.comment.createMany({ data: replyBatch.slice(i, i + CHUNK) });
  }

  // Tüm dizilerin commentCount ve communityRating istatistiklerini SQL üzerinden doğru şekilde yeniden hesapla
  const stats = await prisma.comment.groupBy({
    by: ["movieId"],
    where: {
      movieId: { in: seriesIds },
      parentId: null,
      isHidden: false,
    },
    _count: { id: true },
    _avg: { rating: true },
  });

  const statMap = new Map(
    stats.map((s) => [
      s.movieId,
      {
        count: s._count.id,
        avg: s._avg.rating ? Number(s._avg.rating.toFixed(1)) : 0,
      },
    ])
  );

  // Batch transaction ile MovieCache güncelle
  const UPDATE_CHUNK = 100;
  for (let i = 0; i < seriesIds.length; i += UPDATE_CHUNK) {
    const slice = seriesIds.slice(i, i + UPDATE_CHUNK);
    await prisma.$transaction(
      slice.map((mid) => {
        const st = statMap.get(mid) ?? { count: 0, avg: 0 };
        return prisma.movieCache.update({
          where: { id: mid },
          data: {
            commentCount: st.count,
            communityRating: st.avg,
          },
        });
      })
    );
  }

  console.log(
    `✅ Tamamlandı! ${handcraftedMatched} efsane dizi için özel inceleme + toplam ${rootBatch.length} kök yorum ve ${replyBatch.length} topluluk yanıtı eklendi (100% kapsam).`
  );
}

main()
  .catch((err) => {
    console.error("Hata:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
