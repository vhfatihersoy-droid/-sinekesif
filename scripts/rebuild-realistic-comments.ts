import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/db";
import { safeJsonParse } from "../src/lib/utils";
import type { CastMember } from "../src/types/movie";

const COMMUNITY_USERS = [
  { email: "baris@sinekesif.com", username: "KinoBaris" },
  { email: "selin@sinekesif.com", username: "FilmSeverSelin" },
  { email: "can@sinekesif.com", username: "PerdeArkasiCan" },
  { email: "ece@sinekesif.com", username: "KlasikciEce" },
  { email: "emre@sinekesif.com", username: "GeceSeansiEmre" },
  { email: "burak@sinekesif.com", username: "YonetmenGozuBurak" },
  { email: "derya@sinekesif.com", username: "SinemaNotuDerya" },
  { email: "ozan@sinekesif.com", username: "KaranlikSalonOzan" },
  { email: "seda@sinekesif.com", username: "AltinPortakalSeda" },
  { email: "kaan@sinekesif.com", username: "KurguMeraklisiKaan" },
  { email: "ceren@sinekesif.com", username: "PatlamisMisirCeren" },
  { email: "tolga@sinekesif.com", username: "GiseTakipcisiTolga" },
  { email: "asli@sinekesif.com", username: "SenaryoOkuruAsli" },
  { email: "yigit@sinekesif.com", username: "BeyazPerdeYigit" },
  { email: "irem@sinekesif.com", username: "FilmGunluguIrem" },
  { email: "arda@sinekesif.com", username: "GeceKusuArda" },
  { email: "melis@sinekesif.com", username: "SinemaDefteriMelis" },
  { email: "onur@sinekesif.com", username: "SahneAnaliziOnur" },
  { email: "buse@sinekesif.com", username: "VizyonAvcisiBuse" },
];

interface HandcraftedReview {
  rating: number;
  content: string;
  isSpoiler?: boolean;
  reply?: string;
}

/**
 * En çok ziyaret edilen filmler için gerçek izleyici tonunda,
 * konuya/sahnelere/oyunculara doğrudan değinen özgün Türkçe yorumlar.
 */
const HANDCRAFTED_REVIEWS: Record<string, HandcraftedReview[]> = {
  tt0111161: [
    {
      rating: 10,
      content:
        "Kaç kez izledim sayısını unuttum ama Brooks'un dışarı çıktıktan sonraki sahnesinde hâlâ boğazım düğümleniyor. Umut kavramını bu kadar sade ve sarsıcı anlatan başka film yok.",
      reply:
        "Brooks'un mektubu ve Red'in otobüsteki monoloğu sinema tarihinin en temiz yazılmış sahneleri gerçekten.",
    },
    {
      rating: 10,
      content:
        "Morgan Freeman'ın dış sesi olmasa film bu kadar büyülü olmazdı bence. Andy ile Red'in yirmi yıla yayılan dostluğu insanın içini ısıtıyor.",
    },
    {
      rating: 9,
      content:
        "Çatıdaki bira sahnesi başlı başına bir özgürlük manifestosu. 142 dakika su gibi akıyor, tek bir gereksiz plan yok.",
    },
    {
      rating: 10,
      content:
        "Poster arkasındaki tünel ortaya çıktığında ilk izlediğim gün yerimden zıplamıştım. Yağmur altındaki o sahne aklıma kazındı.",
      isSpoiler: true,
    },
    {
      rating: 8,
      content:
        "Fazla duygusal bulanlar olabiliyor ama bence dönemine göre anlatımı hâlâ taptaze. Özellikle müzik seçimi ve finaldeki sahil karesi çok yerinde.",
    },
    {
      rating: 10,
      content:
        "Hayatımda izlediğim en iyi final. 'Umut iyi bir şeydir, belki de en iyisi' repliği hâlâ aklımda.",
    },
    {
      rating: 9,
      content:
        "Stephen King'in kısa romanından böyle dev bir klasik çıkarmak Frank Darabont'un gerçek ustalığı.",
    },
  ],
  tt0068646: [
    {
      rating: 10,
      content:
        "Marlon Brando'nun daha ilk 10 dakikadaki düğün ofisi sahnesi bile tek başına oyunculuk dersi. Nino Rota'nın müziği çaldığı an tüylerim diken diken oluyor.",
      reply:
        "Al Pacino'nun restoran sahnesindeki göz hareketleri ve dönüşümü de en az Brando kadar unutulmaz.",
    },
    {
      rating: 10,
      content:
        "Sadece bir mafya filmi değil, aile içi güç devri ve masumiyetin kaybı üzerine dev bir tragedya. Michael'ın kapıyı Kay'in yüzüne kapattığı son kare kusursuz.",
      isSpoiler: true,
    },
    {
      rating: 9,
      content:
        "Üç saate yakın süresi ilk başta gözümü korkutmuştu ama temposu o kadar tok ki hiç sıkılmadım. Gordon Willis'in karanlık ışık kullanımı efsane.",
    },
    {
      rating: 10,
      content:
        "Sicilya bölümlerinin sakinliğiyle New York'taki gerilimin kontrastı harika kurulmuş. Sinema tarihinin temel taşı.",
    },
    {
      rating: 8,
      content:
        "İlk yarım saatte çok fazla karakter giriyor, isimleri takip etmek biraz dikkat istiyor ama bir kez içine girince bırakamıyorsunuz.",
    },
    {
      rating: 10,
      content:
        "Vaftiz sahnesindeki paralel kurgu sinema okullarında ders olarak okutulmalı. Tek kelimeyle kusursuz.",
    },
  ],
  tt0468569: [
    {
      rating: 10,
      content:
        "Heath Ledger'ın Joker performansı olmasa yine çok iyi bir suç filmi olurdu ama onunla birlikte bambaşka bir seviyeye çıkmış. Sorgu odası sahnesi hâlâ tüyler ürpertici.",
      reply:
        "Kalem numarası ve hastane çıkışı sahneleri doğaçlamaya yakın bir enerji taşıyor, gerçekten rakipsiz.",
    },
    {
      rating: 9,
      content:
        "Süper kahraman filmi kalıbını kırıp Michael Mann tarzı bir şehir suç gerilimine dönüştürmüş Nolan. İki feribot sahnesi izleyiciyi resmen ahlaki teste sokuyor.",
    },
    {
      rating: 10,
      content:
        "Hans Zimmer'ın o tek notalık gerilim tınısı Joker her ekrana geldiğinde nabzımı yükseltti. Harvey Dent'in çöküşü de çok iyi yazılmış.",
    },
    {
      rating: 9,
      content:
        "IMAX kameralarla çekilen banka soygunu açılışı bugünkü çoğu aksiyon filmine hâlâ taş çıkarır.",
    },
    {
      rating: 8,
      content:
        "Christian Bale'in Batman sesi yer yer kulağı tırmalıyor ama senaryo ve tempo o kadar güçlü ki hiç umursamıyorsunuz.",
    },
    {
      rating: 10,
      content:
        "İkinci kez izlediğimde Joker'in aslında kaosu değil düzenin ikiyüzlülüğünü hedef aldığını daha net fark ettim. Çok katmanlı bir iş.",
    },
  ],
  tt0816692: [
    {
      rating: 10,
      content:
        "Miller gezegeninden döndükten sonra Cooper'ın yılların mesajlarını izlediği sahnede gözyaşlarımı tutamadım. Bilim kurgu ile baba-kız bağını bu kadar iyi birleştiren başka film izlemedim.",
      reply:
        "Hans Zimmer'ın org tınısı o sahneyi resmen kalbe işliyor, her izleyişte aynı etki.",
    },
    {
      rating: 9,
      content:
        "Kenetlenme (docking) sahnesinde nefesimi tutmuşum farkında olmadan. Mümkünse iyi bir ses sistemiyle izleyin, fark yaratıyor.",
    },
    {
      rating: 10,
      content:
        "Kara delik Gargantua'nın görselleştirmesi hem bilimsel hem sanatsal açıdan büyüleyici. TARS'ın mizah anlayışı da filme nefis nefes aldırmış.",
    },
    {
      rating: 8,
      content:
        "Son bölümdeki tesseract kısmında bilimden biraz duygusallığa kayıyor ama yine de 3 saat boyunca tek dakika sıkmayan dev bir sinema deneyimi.",
    },
    {
      rating: 9,
      content:
        "Matthew McConaughey kariyerinin en iyi performanslarından birini vermiş. Jessica Chastain ve Anne Hathaway de çok güçlü.",
    },
    {
      rating: 10,
      content:
        "İzledikten sonra saatlerce görelilik ve solucan delikleri hakkında video izledim. İnsanın ufkunu açan nadir filmlerden.",
    },
  ],
  tt1375666: [
    {
      rating: 10,
      content:
        "Koridordaki yerçekimsiz dövüş sahnesinin CGI değil gerçek dönen setle çekildiğini öğrendiğimde filme hayranlığım ikiye katlandı. Kurgusu saat gibi işliyor.",
    },
    {
      rating: 9,
      content:
        "Rüya içinde rüya katmanlarını izleyiciyi kaybetmeden paralel kurguyla bağlamak büyük maharet. Finaldeki topaç hâlâ arkadaş ortamlarında tartışılıyor.",
      reply:
        "Bence Cobb'un topaca bakmadan çocuklarına koşması zaten cevabın önemli olmadığını gösteriyor.",
    },
    {
      rating: 9,
      content:
        "Hans Zimmer'ın 'Time' parçası çalmaya başladığında filmin bütün yükü omuzlarınıza oturuyor. Leonardo DiCaprio ve Marion Cotillard kimyası harika.",
    },
    {
      rating: 8,
      content:
        "İlk 40 dakikada kuralları açıklamak için biraz fazla diyalog var ama asıl soygun başlayınca tempo hiç düşmüyor.",
    },
    {
      rating: 10,
      content:
        "Üçüncü kez izledim, hâlâ yeni detaylar yakalıyorum. Bilim kurgu ve soygun türünün kusursuz birleşimi.",
    },
  ],
  tt6751668: [
    {
      rating: 10,
      content:
        "İlk yarıda gülerken ikinci yarıda bir anda koltuğa çivilendim. Kapı zili çaldığı o sahneden sonra film tamamen başka bir türe evriliyor, müthiş bir senaryo.",
      reply:
        "Bong Joon-ho'nun türler arası geçişteki rahatlığı inanılmaz, merdiven metaforu her karede hissediliyor.",
    },
    {
      rating: 10,
      content:
        "Sınıf farkını koku detayı üzerinden bu kadar incelikli ve acımasız anlatması beni çok sarstı. Oscar'ı sonuna kadar hak etti.",
    },
    {
      rating: 9,
      content:
        "Ev tasarımı başlı başına bir karakter gibi kullanılmış. Yağmur gecesi merdivenlerden aşağı indikleri sahne sinematografi dersi.",
    },
    {
      rating: 9,
      content:
        "Ne kötü karakter var ne tamamen masum; sistemin herkesi nasıl sıkıştırdığını kara mizahla yüzümüze vuruyor.",
    },
    {
      rating: 8,
      content:
        "Finaldeki şiddet patlaması beni biraz şaşırttı ama baştan beri biriken gerilimin tek mantıklı çıkışı oydu sanırım.",
    },
  ],
  tt15239678: [
    {
      rating: 10,
      content:
        "Paul'ün kum solucanına bindiği sahne ve siyah-beyaz Giedi Prime arenası sinemada yaşadığım en görkemli anlardandı. Denis Villeneuve çağımızın en iyi görsel anlatıcısı.",
      reply:
        "Ses tasarımı gerçekten başkaydı, solucan yaklaşırken koltuklar titriyordu.",
    },
    {
      rating: 9,
      content:
        "İlk filmi biraz giriş gibi bulanlar burada aradığını fazlasıyla bulacak. Timothée Chalamet'nin güney konuşmasındaki dönüşümü tüyler ürperticiydi.",
    },
    {
      rating: 9,
      content:
        "Austin Butler, Feyd-Rautha rolünde resmen parlamış. Javier Bardem'in Stilgar performansı da filme harika bir ton katmış.",
    },
    {
      rating: 8,
      content:
        "Kitaptaki bazı siyasi detaylar hızlandırılmış ama 166 dakikalık sürede anlatılabilecek en epik uyarlama olmuş.",
    },
    {
      rating: 10,
      content:
        "Mesih mitinin nasıl tehlikeli bir araca dönüştüğünü büyük bütçeli bir gişe filminde bu kadar cesur anlatması alkışlık.",
    },
  ],
  tt15398776: [
    {
      rating: 9,
      content:
        "Üç saat boyunca çoğunlukla insanların kapalı odalarda konuştuğu bir filmin bu kadar gerilimli akması tamamen kurgu ve Ludwig Göransson'un müzikleri sayesinde.",
      reply:
        "Trinity testindeki o sessizlik anı sinemada nefes aldırmadı resmen.",
    },
    {
      rating: 10,
      content:
        "Cillian Murphy'nin sadece bakışlarıyla vicdan azabını anlattığı final sahnesi unutulmaz. Robert Downey Jr. da Strauss rolünde çok iyiydi.",
    },
    {
      rating: 8,
      content:
        "Siyah-beyaz ve renkli zaman çizgilerini ilk yarım saatte oturtmak biraz dikkat gerektiriyor ama sonra her şey taş gibi yerine oturuyor.",
    },
    {
      rating: 9,
      content:
        "Bilimsel bir başarının nasıl insanlığın kâbusuna dönüştüğünü ders vermeden hissettiriyor. Yılın en güçlü biyografik dramı.",
    },
    {
      rating: 7,
      content:
        "Görsel ve teknik olarak çok yüksek seviye ama son bir saatteki güvenlik soruşturması kısmı bana biraz uzun geldi.",
    },
  ],
  tt2582802: [
    {
      rating: 10,
      content:
        "J.K. Simmons ekrana her girdiğinde benim bile elim ayağım titredi. 'Not quite my tempo' sahnesi sinema tarihine geçti.",
      reply:
        "Finaldeki Caravan solosu kadar kalp atışımı hızlandıran başka bir final sahnesi hatırlamıyorum.",
    },
    {
      rating: 10,
      content:
        "Bir caz davulcusunun hikâyesini aksiyon filmi geriliminde izletmek Damien Chazelle'in dehası. 106 dakika tek nefeste bitiyor.",
    },
    {
      rating: 9,
      content:
        "Mükemmeliyetçilik ile psikolojik şiddet arasındaki ince çizgiyi çok sert sorgulatıyor. Finalde sevinmeli mi üzülmeli mi bilemiyorsunuz.",
    },
    {
      rating: 9,
      content:
        "Miles Teller gerçekten davul çalmış, kan ter içindeki sahneler o yüzden bu kadar gerçek hissettiriyor.",
    },
  ],
  tt0137523: [
    {
      rating: 10,
      content:
        "Tüketim kültürüne ve modern yalnızlığa 1999'dan yapılan eleştiri bugün hâlâ daha da geçerli. Pixies çalarken biten o final efsane.",
    },
    {
      rating: 9,
      content:
        "İkinci kez izlediğinizde tüm diyalogların anlamı tamamen değişiyor. Edward Norton ve Brad Pitt'in enerjisi inanılmaz.",
      reply:
        "İlk izleyişte kaçırdığım o tek karelik Tyler flash'larını ikinci izleyişte fark etmek çok keyifliydi.",
    },
    {
      rating: 9,
      content:
        "David Fincher'ın kurgu hızı ve kamera hareketleri filme müthiş bir anarşik ritim kazandırmış.",
    },
    {
      rating: 8,
      content:
        "Bazı sahneleri fazla abartılı bulsam da alt metni ve sürpriziyle 90'ların en kült işlerinden biri.",
    },
  ],
  tt0133093: [
    {
      rating: 10,
      content:
        "1999 yılında bu görsel dili ve felsefi kurguyu bir araya getirmek akıl almaz. Kırmızı hap sahnesi hâlâ pop kültürün zirvesinde.",
    },
    {
      rating: 9,
      content:
        "Lobi çatışması ve mermi zamanı (bullet time) sahneleri üzerinden 25 yıldan fazla geçmesine rağmen hâlâ taş gibi duruyor.",
    },
    {
      rating: 10,
      content:
        "Hem aksiyon hem de simülasyon felsefesi açısından çığır açıcı. Keanu Reeves, Laurence Fishburne ve Hugo Weaving üçlüsü kusursuz.",
    },
    {
      rating: 9,
      content:
        "Yeşil renk paleti ve siberpunk atmosferi o kadar karakteristik ki tek karesinden tanınıyor.",
    },
  ],
  tt2758880: [
    {
      rating: 9,
      content:
        "3 saat 16 dakika boyunca neredeyse sadece diyalogla insanı ekrana bağlayabilen tek yönetmen Nuri Bilge Ceylan olabilir. Haluk Bilginer'in Aydın performansı devleşmiş.",
      reply:
        "Demet Akbağ ile şömine başındaki uzun hesaplaşma sahnesi edebiyat eseri gibiydi.",
    },
    {
      rating: 10,
      content:
        "Kapadokya'nın kış sessizliği ve kar altındaki taş odalar filmin ruh halini birebir yansıtıyor. Aydın'ın kendi kibrini göremeyişi çok tanıdık ve sarsıcı.",
    },
    {
      rating: 8,
      content:
        "Sabırlı bir izleme istiyor ama diyalogların keskinliği ve Çehov tadındaki atmosferi Altın Palmiye'yi neden aldığını kanıtlıyor.",
    },
    {
      rating: 9,
      content:
        "Nejat İşler'in kısa ama çok etkili sahnesi bile filmin bütün sınıfsal gerilimini özetliyor.",
    },
  ],
  tt33764258: [
    {
      rating: 9,
      content:
        "Christopher Nolan'ın mitolojiye pratik efektlerle ve devasa IMAX ölçeğiyle yaklaşması müthiş olmuş. Fırtınalı deniz sahneleri nefes kesiyor.",
      reply:
        "Gerçek mekân çekimleri CGI ağırlıklı fantastik filmlerden hemen ayırıyor kendini.",
    },
    {
      rating: 8,
      content:
        "Homeros'un destanını sinematik bir hayatta kalma ve eve dönüş hikâyesine çok iyi sığdırmışlar. Müzikler epik atmosferi iyice büyütüyor.",
    },
    {
      rating: 9,
      content:
        "2026'nın en büyük sinema olayı dedikleri kadar varmış. Hem görsel ölçek hem karakter ağırlığı açısından salonu dolduran bir yapım.",
    },
    {
      rating: 7,
      content:
        "Görsellik ve ses tasarımı 10 üzerinden 10 ama bazı mitolojik bölümler biraz hızlı geçilmiş gibi hissettim.",
    },
  ],
  tt12042730: [
    {
      rating: 9,
      content:
        "Andy Weir'ın kitabını okurken en çok sevdiğim dostluk dinamiğini perdeye harika taşımışlar. Ryan Gosling hem mizahı hem dramı çok iyi dengeliyor.",
      reply:
        "Rocky ile iletişim kurdukları sahnelerde salondaki herkes gülüyordu, çok sıcak bir bilim kurgu olmuş.",
    },
    {
      rating: 8,
      content:
        "Marslı tadında problem çözme odaklı ama duygusal olarak daha da kalbe dokunan bir uzay macerası. 2026'nın sürpriz favorim oldu.",
    },
    {
      rating: 9,
      content:
        "Bilimsel detayları sıkmadan anlatması ve finalindeki duygusal tonu çok başarılı. Kesinlikle büyük ekranda izlenmeli.",
    },
  ],
  tt1392190: [
    {
      rating: 10,
      content:
        "İki saatlik kesintisiz bir çöl kovalamacası nasıl bu kadar sanatsal çekilebilir? Gerçek patlamalar, canlı alevli gitarcı ve kusursuz kurgu!",
      reply:
        "Charlize Theron'un Furiosa'sı aksiyon sinemasının en unutulmaz karakterlerinden biri oldu.",
    },
    {
      rating: 9,
      content:
        "Neredeyse hiç açıklama diyaloğu olmadan bütün bir distopik dünyayı aksiyonun içinde anlatıyor. George Miller resmen ders vermiş.",
    },
    {
      rating: 9,
      content:
        "Renk paleti, Junkie XL müzikleri ve ses tasarımı tek kelimeyle çılgınca. Modern aksiyon sinemasının zirvesi.",
    },
    {
      rating: 8,
      content:
        "Hikâye basit ama uygulama kusursuz. Adrenalin arayan herkesin mutlaka görmesi gereken bir iş.",
    },
  ],
  tt3659388: [
    {
      rating: 9,
      content:
        "Bilim kurguyu karanlık distopya yerine iyimserlik, zekâ ve mizahla anlatması çok ferahlatıcı. Matt Damon tek başına ekranı dolduruyor.",
    },
    {
      rating: 8,
      content:
        "Patates yetiştirme sahneleri ve disko müzikleriyle Mars'ta hayatta kalma mücadelesi izlerken hem gerildim hem çok eğlendim.",
    },
    {
      rating: 8,
      content:
        "Ridley Scott'ın en akıcı ve keyifli filmlerinden biri. Ailece bile rahatlıkla izlenebilecek kaliteli bir yapım.",
    },
  ],
  tt1663202: [
    {
      rating: 9,
      content:
        "Emmanuel Lubezki'nin sadece doğal ışıkla çektiği karlı orman görüntüleri inanılmaz. Ayı sahnesinde ekrana bakarken gerim gerim gerildim.",
    },
    {
      rating: 8,
      content:
        "Leonardo DiCaprio o Oscar'ı gerçekten dişini tırnağına takarak almış. Tom Hardy de Fitzgerald rolünde müthiş oynuyor.",
    },
    {
      rating: 8,
      content:
        "Zaman zaman temposu ağırlaşıyor ama soğuğu ve çaresizliği izleyiciye bu kadar fiziksel hissettiren çok az film var.",
    },
  ],
  tt1517268: [
    {
      rating: 8,
      content:
        "Sadece pembe bir nostalji komedisi beklerken Greta Gerwig'in bu kadar zeki bir toplumsal taşlama çıkarması beni çok şaşırttı. Ryan Gosling'in 'I'm Just Ken' sahnesi kahkaha attırdı.",
      reply:
        "Margot Robbie ile Ryan Gosling ikilisi gerçekten filmin tüm enerjisini sırtlamış.",
    },
    {
      rating: 7,
      content:
        "Sanat yönetimi, set tasarımları ve kostümler tam anlamıyla şölen. İkinci yarıda mesaj verme kaygısı biraz fazla doğrudanlaşıyor ama yine de çok keyifli.",
    },
    {
      rating: 6,
      content:
        "İlk bir saati aşırı eğlenceliydi, Barbie Diyarı'ndaki esprilere çok güldüm ama sonlara doğru temposu biraz düştü.",
    },
    {
      rating: 8,
      content:
        "Billie Eilish'in şarkısının girdiği sahnede bir anda duygusallaştım. Popüler kültür malzemesinden bu kadar akıllı bir senaryo çıkması büyük başarı.",
    },
  ],
  tt7286456: [
    {
      rating: 9,
      content:
        "Joaquin Phoenix'in merdiven dansı ve talk-show sahnesi tek kelimeyle sarsıcı. Çizgi roman uyarlamasından çok 70'ler Scorsese sineması tadında bir psikolojik çöküş portresi.",
      reply:
        "Hildur Guðnadóttir'in çello müzikleri Arthur'un yalnızlığını iliklerine kadar hissettiriyor.",
    },
    {
      rating: 8,
      content:
        "Gotham'ın kirli ve bunaltıcı atmosferini çok iyi kurmuşlar. İzlerken insanın üstüne çöken ağır bir tonu var ama gözünü ayıramıyorsun.",
    },
    {
      rating: 9,
      content:
        "Arthur Fleck'in kahkaha nöbetleri izleyiciyi hem üzüyor hem geriyor. Phoenix o Oscar'ı sonuna kadar hak etti.",
    },
    {
      rating: 7,
      content:
        "Oyunculuk ve sinematografi çok üst düzey, sadece Taxi Driver etkisini biraz fazla belirgin buldum.",
    },
  ],
  tt4154796: [
    {
      rating: 9,
      content:
        "On yıllık hikâyeyi bu kadar duygusal ve tatmin edici bağlamak kolay değildi. Portalların açıldığı o an sinema salonundaki alkışları hiç unutmayacağım.",
      reply:
        "Tony Stark'ın 'I am Iron Man' repliğiyle vedası bütün seriyi tek cümlede özetledi.",
    },
    {
      rating: 8,
      content:
        "İlk bir saatteki kayıp ve yas atmosferi bir gişe filmine göre şaşırtıcı derecede olgun. Zaman soygunu bölümü ise tam bir hayran şöleni.",
    },
    {
      rating: 9,
      content:
        "Üç saat boyunca bir an bile sıkılmadım, son 45 dakikadaki büyük savaş sinema tarihinin en coşkulu finallerinden biri.",
    },
    {
      rating: 7,
      content:
        "Zaman yolculuğu kurallarında ufak mantık açıkları var ama duygusal ağırlığı o kadar güçlü ki izlerken hiç takılmıyorsunuz.",
    },
  ],
};

// --- Konu/Tema Yakalayıcı (Filmin gerçek özetinden tema çıkarır) ---
interface ThemeCue {
  pattern: RegExp;
  lines: string[];
}

const THEME_CUES: ThemeCue[] = [
  {
    pattern: /uzay|gezegen|galaksi|yıldız|mars|astronot|evren/i,
    lines: [
      "Uzay atmosferini ve sonsuzluk hissini çok iyi geçirmiş, ses tasarımıyla birleşince içine çekiyor.",
      "Bilim kurgu evreni sırıtmıyor, özellikle uzay sekanslarının görsel işçiliği bayağı kaliteli.",
    ],
  },
  {
    pattern: /savaş|asker|cephe|ordu|çatışma|bingazi|truva/i,
    lines: [
      "Savaş atmosferinin sertliğini ve karakterlerin yaşadığı psikolojik yükü abartıya kaçmadan aktarmış.",
      "Çatışma sahnelerindeki gerçekçilik ve ses kullanımı izlerken resmen o anın içine sokuyor.",
    ],
  },
  {
    pattern: /soygun|banka|hırsız|çete|mafya|suç|kartel|tetikçi|suikast/i,
    lines: [
      "Planın adım adım işleyişi ve ters giden anlardaki panik hissi filmi çok sürükleyici yapmış.",
      "Suç ve aksiyon dengesini iyi tutturmuş, özellikle gerilimin yükseldiği yüzleşme sahneleri keyifliydi.",
    ],
  },
  {
    pattern: /cinayet|dedektif|soruşturma|katil|gizem|ipucu|kayıp/i,
    lines: [
      "Son yarım saate kadar kimden şüpheleneceğimi şaşırdım, gizem kurgusu izleyiciyi diri tutuyor.",
      "İpuçlarını gözümüze sokmadan yerleştirmesi hoşuma gitti, finalde taşlar yerine oturuyor.",
    ],
  },
  {
    pattern: /aile|baba|anne|kardeş|çocuk|oğul|kız|dostluk/i,
    lines: [
      "Karakterler arasındaki aile ve bağ dinamikleri çok samimi yazılmış, yer yer duygulandırdı.",
      "İnsan ilişkilerine dokunan sahneleri sayesinde sadece olay örgüsü değil duygusal tarafı da güçlü kalmış.",
    ],
  },
  {
    pattern: /müzik|şarkı|grup|konser|davul|piyano|beste|sahne/i,
    lines: [
      "Müzik kullanımı filmin ruhunu taşıyor, birkaç sahnede sırf ritim ve ses kurgusu için bile izlenir.",
      "Şarkı seçimleri ve sahne enerjisi filmi bambaşka bir havaya sokmuş.",
    ],
  },
  {
    pattern: /korku|hayalet|lanet|şeytan|canavar|palyaço|kâbus|kabus|zombi|vampir/i,
    lines: [
      "Gece ışıkları kapatıp izledim, bazı sahnelerde gerçekten gerildim. Atmosfer kurulumu başarılı.",
      "Sadece ani ses efektlerine yaslanmayıp tekinsiz bir hava yakalaması korku severler için artı puan.",
    ],
  },
  {
    pattern: /kahraman|mutant|marvel|dc|güç|süper|wakanda|gotham|örümcek/i,
    lines: [
      "Görsel efektler ve aksiyon koreografisi büyük ekran tadında, karakterlerin esprili atışmaları da tempoyu canlı tutuyor.",
      "Süper kahraman formülünün içinde karakter çatışmasına yer açması filmi sıradan gişe işlerinden ayırmış.",
    ],
  },
  {
    pattern: /aşk|romantik|evlilik|sevgili|ayrılık|kalp/i,
    lines: [
      "İki başrol arasındaki kimya çok doğal duruyor, zorlama romantizm klişelerine düşmemesi güzel.",
      "Duygusal sahneleri abartıya kaçmadan incelikli işlemiş, izledikten sonra sıcak bir his bırakıyor.",
    ],
  },
  {
    pattern: /distopya|gelecek|yapay zeka|robot|sanal|kıyamet/i,
    lines: [
      "Kurduğu gelecek tasviri hiç uzak gelmiyor, film bittikten sonra üzerine düşündüren güzel soruları var.",
      "Görsel dünya tasarımı ve fikirleri itibarıyla bilim kurgu severlerin ilgisini çekecek bir iş.",
    ],
  },
  {
    pattern: /tarihi|tarihî|biyografi|yüzyıl|mahkeme|dava|hukuk|imparator|krallık/i,
    lines: [
      "Dönem atmosferi, kostümler ve mekânlar çok özenli; tarihsel arka planın ağırlığını hissettiriyor.",
      "Biyografik/tarihi anlatıyı sıkmadan, güçlü oyunculuklarla akıcı bir drama dönüştürmeyi başarmış.",
    ],
  },
];

const SHORT_CASUAL_HIGH = [
  "Dün akşam tesadüfen açtım, \"{title}\" bittikten sonra bir süre ekrana bakakaldım. Gerçekten çok iyiydi.",
  "\"{title}\" için bu kadar geç kaldığıma üzüldüm, baştan sona su gibi aktı.",
  "Beklentim yüksekti ama \"{title}\" fazlasıyla karşıladı, uzun zamandır bu kadar içine çeken bir film izlememiştim.",
  "Gece yarısı sadece ilk 20 dakikasına bakarım diye açtım, bitirmeden kapatamadım. Net tavsiye.",
  "Hem temposu hem de atmosferi çok sağlam; izleme listesinde bekletenler hiç ertelemesin.",
  "Final jeneriği akarken 'iyi ki izlemişim' dedirten nadir yapımlardan.",
];

const SHORT_CASUAL_MID = [
  "Hafta sonu kafa dağıtmak için \"{title}\" açtım, beklentiyi aşırı yükseltmeden izlerseniz gayet keyifli.",
  "Kusursuz değil ama \"{title}\" kendini sıkmadan izlettiriyor, akşam için güzel tercih.",
  "İlk yarım saat biraz yavaş ısındı ama sonra açıldı, genel olarak tatmin edici buldum.",
  "Ortalama üstü bir seyirlik; birkaç çok iyi sahnesi filmi rahatlıkla kurtarıyor.",
  "Arkadaş tavsiyesiyle izledim, türünü sevenlerin keyif alacağı dengeli bir yapım.",
  "Büyük bir başyapıt değil tabii ama akışı rahat, vaktimi güzel değerlendirdim.",
];

const SHORT_CASUAL_LOW = [
  "Fikri kâğıt üzerinde güzel duruyordu ama \"{title}\" uygulama tarafında bayağı zayıf kalmış.",
  "Oyuncu kadrosuna aldanıp açtım, senaryodaki kopukluklar yüzünden filmin içine bir türlü giremedim.",
  "İzlenmez değil ama finaline geldiğimde 'keşke daha iyi yazılsaymış' dedirtti.",
  "Bazı sahneleri kurtarıyor fakat genel tempo dağınık, çok bir şey beklemeden izlemek lazım.",
  "Yarısında biraz sıkıldım açıkçası, potansiyelini harcamış bir yapım olmuş.",
  "Çok yüksek beklentiyle oturmayın; ortalama altı ama zaman geçirmelik bir deneme.",
];

const CRITIQUE_NUANCES = [
  "Tek eleştirim orta bölümde temponun biraz düşmesi oldu ama finalde toparlıyor.",
  "Yan karakterler biraz daha derin işlense 10 üzerinden 10'luk bir iş çıkabilirmiş.",
  "Bazı sahnelerde kurgu biraz hızlı atlıyor gibi geldi ama genel bütünlüğü bozmuyor.",
  "İkinci yarıdaki birkaç tercih herkesin hoşuna gitmeyebilir ama ben cesur buldum.",
  "Ses miksajı yer yer diyalogları bastırsa da müzik seçimleri atmosfere çok yakışmış.",
  "Süresi 15 dakika daha kısa olsa daha vurucu olabilirmiş, yine de keyifle izledim.",
];

const GENRE_STYLE_NOTES: Record<string, string[]> = {
  Aksiyon: [
    "Dövüş ve takip sahnelerinde kamerayı titretmeden net çekmeleri büyük artı.",
    "Aksiyon temposu neredeyse hiç düşmüyor, özellikle son çeyrek çok hareketli.",
  ],
  Dram: [
    "Ajitasyona kaçmadan sakin ama vurucu bir dram kurması çok hoşuma gitti.",
    "Karakterlerin sessiz kaldığı anlar bile diyaloglar kadar çok şey anlatıyor.",
  ],
  "Bilim Kurgu": [
    "Bilim kurgu fikirleri sadece süs olarak kalmamış, hikâyenin merkezine oturmuş.",
    "Görsel tasarımı ve dünya kurulumu türün meraklılarını fazlasıyla tatmin eder.",
  ],
  Gerilim: [
    "Tansiyonu kademeli olarak yükseltiyor, son 20 dakikada yerimde duramadım.",
    "Karanlık atmosferi ve belirsizlik hissi filmi sonuna kadar sürüklemiş.",
  ],
  Komedi: [
    "Zorlama şakalardan uzak, birkaç sahnede gerçekten sesli güldüm.",
    "Diyalogların ritmi çok eğlenceli, modu düşük bir günde birebir.",
  ],
  Suç: [
    "Suç dünyasının gri tonlarını ve karakterlerin ikilemlerini gerçekçi vermiş.",
    "Polisiye/suç gerilimi sevenler için temposu ve kurgusu gayet doyurucu.",
  ],
  Korku: [
    "Sırf jumpscare ile değil, gerilimli bekleyişle korkutması çok daha etkili olmuş.",
    "Mekân kullanımı ve karanlık atmosfer gece izleyenleri epey gerecektir.",
  ],
  Gizem: [
    "Hikâye boyunca kendi teorilerimi üretip durdum, sürprizleri iyi saklamışlar.",
    "Gizem unsuru hiç sönmüyor, finale kadar merakı diri tutmayı başarmış.",
  ],
  Romantik: [
    "Samimi diyalogları ve sıcak atmosferiyle kalbe dokunan güzel bir film.",
    "Duygu geçişleri çok doğal, klişeye boğulmadan içten bir hikâye anlatmış.",
  ],
  Animasyon: [
    "Çizim kalitesi ve renk paleti harika, her yaştan izleyicinin keyif alacağı bir iş.",
    "Çocuk filmi deyip geçmemek lazım, alt metni yetişkinlere de çok güzel dokunuyor.",
  ],
  Fantastik: [
    "Yarattığı fantastik atmosfer ve sanat yönetimi gerçekten göz dolduruyor.",
    "Görsel ölçeği ve masalsı tonuyla gerçek dünyadan keyifli bir kaçış sunuyor.",
  ],
  Macera: [
    "Keşif ve yolculuk duygusu çok canlı, tempolu bir macera izlemek isteyenlere göre.",
    "Ekip içi diyaloglar ve mekân çeşitliliği filmi hiç sıkmadan götürüyor.",
  ],
  Tarih: [
    "Kostüm ve dönem detayları o kadar inandırıcı ki izlerken o yıllara gidiyorsunuz.",
    "Tarihi arka planı insani bir hikâyeyle birleştirince çok daha etkileyici olmuş.",
  ],
};

const REPLY_AGREE = [
  "Aynen katılıyorum, özellikle son bölümdeki atmosfer beni de çok etkiledi.",
  "Ben de aynı noktada çok yükseldim, kesinlikle hafızada kalan bir iş olmuş.",
  "Güzel özetlemişsin, oyunculuklar gerçekten filmin en güçlü tarafı.",
  "Tavsiye üzerine izlemiştim, tam senin dediğin gibi çıktı.",
];

const REPLY_NUANCE = [
  "Ben o kadar yüksek puan vermedim ama görsel atmosferi konusunda haklısın.",
  "İlk yarı bana biraz ağır geldi açıkçası, ama finali gerçekten toparlamış.",
  "İkinci kez izleyince detaylar daha çok hoşuma gitti, şans verilmeli bence.",
  "Katılıyorum, müzik seçimi olmasa etkisi yarı yarıya azalırdı bence.",
];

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

/**
 * Filmin IMDb puanı, oy sayısı ve vitrin durumuna göre doğal ve değişken yorum sayısı belirler.
 * Böylece her filmde sabit 3 yorum yerine 1 ile 12 arasında gerçekçi bir dağılım oluşur.
 */
function computeTargetRootComments(movie: {
  id: number;
  imdbRating: number;
  imdbVotes: number;
  dataSource: string;
}): number {
  const seed = hashSeed(`cnt:${movie.id}`);
  const isShowcase =
    movie.dataSource === "CURATED" || movie.dataSource === "ENRICHED";

  if (movie.dataSource === "CURATED") {
    // 90 küratörlü klasik/modern film: 6 - 12 yorum
    if (movie.imdbRating >= 8.5 || movie.imdbVotes >= 1_000_000) {
      return 8 + (seed % 5); // 8..12
    }
    if (movie.imdbRating >= 7.8) {
      return 6 + (seed % 4); // 6..9
    }
    return 4 + (seed % 4); // 4..7
  }

  if (isShowcase) {
    // 6.000+ afişli vitrin filmi: puana ve oy sayısına göre 1 - 10 arası değişken
    if (movie.imdbRating >= 8.2 && movie.imdbVotes >= 150_000) {
      return 7 + (seed % 4); // 7..10
    }
    if (movie.imdbRating >= 7.8 || movie.imdbVotes >= 250_000) {
      return 5 + (seed % 4); // 5..8
    }
    if (movie.imdbRating >= 7.0) {
      return 3 + (seed % 4); // 3..6
    }
    if (movie.imdbRating >= 6.0) {
      return 2 + (seed % 3); // 2..4
    }
    return 1 + (seed % 3); // 1..3
  }

  // Arşiv (IMDB_DATASET) filmleri: 1 - 5 arası değişken
  if (movie.imdbRating >= 8.0 && movie.imdbVotes >= 5_000) {
    return 3 + (seed % 3); // 3..5
  }
  if (movie.imdbRating >= 7.0) {
    return 2 + (seed % 2); // 2..3
  }
  if (movie.imdbRating >= 5.8) {
    return 1 + (seed % 2); // 1..2
  }
  return 1;
}

function generateRealisticReview(
  movie: {
    id: number;
    title: string;
    overview: string;
    releaseYear: number;
    runtime: number;
    genresJson: string;
    director: string;
    castJson: string;
    imdbRating: number;
    dataSource: string;
  },
  idx: number,
  reviewerRating: number
): string {
  const seed = hashSeed(`${movie.id}:realistic:${idx}`);
  const baseStyleOffset = hashSeed(`style:${movie.id}`);
  const genres = safeJsonParse<string[]>(movie.genresJson, ["Dram"]);
  const cast = safeJsonParse<CastMember[]>(movie.castJson, []);
  const primaryGenre = genres[0] ?? "Dram";

  const hasDirector =
    movie.director &&
    movie.director !== "IMDb Kayıtlı" &&
    movie.director !== "Bilinmiyor";
  // Yalnızca CURATED filmlerde kadro başrol sırasına göre doğrulanmıştır
  const actor1 = movie.dataSource === "CURATED" ? cast[0]?.name : undefined;
  const actor2 = movie.dataSource === "CURATED" ? cast[1]?.name : undefined;

  // Filmin özetindeki gerçek temalardan eşleşen satırları bul
  const matchedThemeLines: string[] = [];
  for (const cue of THEME_CUES) {
    if (cue.pattern.test(movie.overview)) {
      matchedThemeLines.push(pick(cue.lines, seed + matchedThemeLines.length));
    }
  }

  const genreLines = GENRE_STYLE_NOTES[primaryGenre] ?? GENRE_STYLE_NOTES.Dram;
  const genreLine = pick(genreLines, seed >> 2);

  // Yorumcunun verdiği puana göre ton belirle (herkes aynı tonda konuşmasın)
  const sentiment =
    reviewerRating >= 8 ? "high" : reviewerRating >= 6 ? "mid" : "low";

  // Aynı filmdeki yorumların her biri farklı stilde (6 farklı yapı, döngüsel dağıtım)
  const style = (baseStyleOffset + idx) % 6;

  if (style === 0) {
    // Kısa & samimi tek-iki cümlelik gerçek kullanıcı yorumu
    const pool =
      sentiment === "high"
        ? SHORT_CASUAL_HIGH
        : sentiment === "mid"
          ? SHORT_CASUAL_MID
          : SHORT_CASUAL_LOW;
    const base = pick(pool, seed).replace("{title}", movie.title);
    if (actor1 && sentiment !== "low" && seed % 2 === 0) {
      return `${base} Özellikle ${actor1} rolüne çok yakışmış.`;
    }
    return base;
  }

  if (style === 1) {
    // Yönetmen / anlatım & tema odaklı yorum
    const parts: string[] = [];
    if (hasDirector) {
      if (sentiment === "high") {
        parts.push(
          `${movie.director}, "${movie.title}" ile gerçekten güçlü bir sinema dili kurmuş.`
        );
      } else if (sentiment === "mid") {
        parts.push(
          `${movie.director}'ın anlatımı temiz; "${movie.title}" beklentiyi dengeli biçimde karşılıyor.`
        );
      } else {
        parts.push(
          `${movie.director} imzasını görünce daha vurucu bir iş beklemiştim ama "${movie.title}" biraz yarım kalmış.`
        );
      }
    } else {
      parts.push(
        `${movie.releaseYear} yapımları arasında "${movie.title}" atmosferiyle dikkat çekiyor.`
      );
    }

    if (matchedThemeLines.length > 0 && sentiment !== "low") {
      parts.push(matchedThemeLines[0]);
    } else {
      parts.push(genreLine);
    }

    if (sentiment === "mid" && seed % 2 === 0) {
      parts.push(pick(CRITIQUE_NUANCES, seed >> 4));
    }
    return parts.join(" ");
  }

  if (style === 2) {
    // Oyuncu performansı odaklı yorum
    if (actor1 && actor2) {
      if (sentiment === "low") {
        return `${actor1} ve ${actor2} ellerinden geleni yapmış ama senaryo maalesef kadronun hakkını verememiş. ${pick(CRITIQUE_NUANCES, seed)}`;
      }
      return `${actor1} ile ${actor2} arasındaki ekran kimyası filmi tek başına yukarı taşımış. ${matchedThemeLines[0] ?? genreLine}`;
    }
    if (actor1) {
      return `${actor1} başrolde çok inandırıcı oynamış, sırf performansı için bile "${movie.title}" izlenir. ${genreLine}`;
    }
    return `${matchedThemeLines[0] ?? genreLine} ${movie.runtime} dakikalık süresi boyunca temposunu iyi koruyor.`;
  }

  if (style === 3) {
    // Dönem / vizyon bağlamlı yorum
    if (movie.releaseYear >= 2025) {
      if (sentiment === "low") {
        return `${movie.releaseYear} vizyonunda merakla beklediğim filmlerdendi ama açıkçası biraz hayal kırıklığı oldu. ${pick(CRITIQUE_NUANCES, seed)}`;
      }
      return `${movie.releaseYear} yılının en merak ettiğim filmlerindendi, "${movie.title}" kesinlikle boşa çıkarmadı. ${matchedThemeLines[0] ?? genreLine}`;
    }
    if (sentiment === "low") {
      return `${movie.releaseYear} çıkışlı bu yapımı yeni izleme fırsatı buldum ama günümüzde biraz eskimiş ve tahmin edilebilir geldi.`;
    }
    return `${movie.releaseYear}'te vizyondayken kaçırmıştım, dün akşam izleyip ne kadar iyi olduğunu gördüm. ${matchedThemeLines[0] ?? genreLine}`;
  }

  if (style === 4) {
    // Süre & tempo + hafif eleştirel/dengeli yorum
    const runtimeComment =
      movie.runtime >= 145
        ? `${movie.runtime} dakikalık süresi başta gözümü korkutmuştu ama hikâye içine alınca zamanın nasıl geçtiğini anlamadım.`
        : movie.runtime <= 100
          ? `${movie.runtime} dakika olması harika, hiç lafı dolandırmadan derdini anlatıp bitiriyor.`
          : `Tempo açısından oldukça dengeli ilerliyor, ne aceleye gelmiş ne de gereksiz uzamış.`;

    if (sentiment === "low") {
      return `${pick(SHORT_CASUAL_LOW, seed >> 1).replace("{title}", movie.title)} ${pick(CRITIQUE_NUANCES, seed >> 3)}`;
    }
    return `${runtimeComment} ${genreLine}${sentiment === "mid" ? " " + pick(CRITIQUE_NUANCES, seed >> 5) : ""}`;
  }

  // style === 5: Konu & sahne hissiyatı odaklı yorum
  if (sentiment === "low") {
    return `"${movie.title}" için çok farklı bir şeyler beklemiştim; fikir fena değil ama diyaloglar ve kurgu biraz yüzeysel kalmış.`;
  }
  const themeBit = matchedThemeLines[0] ?? genreLine;
  const directorBit = hasDirector
    ? ` ${movie.director}'ın detaylara gösterdiği özen fark ediliyor.`
    : "";
  return `${themeBit}${directorBit} ${sentiment === "high" ? "Bitince bir süre etkisinden çıkamadım." : "Keyifli bir akşam filmi arayanlara öneririm."}`;
}

function computeReviewerRating(imdbRating: number, seed: number, idx: number): number {
  const base = imdbRating > 0 ? imdbRating : 6.5;
  // Gerçekçi dağılım: çoğunluk IMDb civarında, bazıları ±1 veya nadiren ±2 puan farklı
  const spreads = [0.6, -0.3, 0.2, 1.0, -0.8, 0.4, -1.2, 0.8, 0.0, -0.5, 1.1, -1.5];
  const offset = spreads[(seed + idx) % spreads.length];
  return Math.max(2, Math.min(10, Math.round(base + offset)));
}

async function ensureCommunityUsers(): Promise<string[]> {
  const passwordHash = await bcrypt.hash(
    process.env.NODE_ENV !== "production"
      ? "demo1234"
      : crypto.randomBytes(24).toString("hex"),
    10
  );

  for (const u of COMMUNITY_USERS) {
    await prisma.user.upsert({
      where: { email: u.email },
      create: {
        email: u.email,
        username: u.username,
        passwordHash,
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
  const userIds = await ensureCommunityUsers();
  console.log(`Topluluk profil sayısı: ${userIds.length}`);

  // 1. Önceki otomatik oluşturulan demo yorumlarını hızlıca temizle (orijinal seed ve gerçek kullanıcı yorumlarını koru)
  // SQLite'da parentId tek başına indekslenmediği için toplu silmede O(N^2) cascade taramasını önlemek adına önce bağımlı kayıtları silip FK kontrolünü geçici kapatıyoruz
  await prisma.$executeRawUnsafe(`DELETE FROM CommentVote WHERE commentId LIKE 'cm_demo_%'`);
  await prisma.$executeRawUnsafe(`DELETE FROM CommentReport WHERE commentId LIKE 'cm_demo_%'`);
  await prisma.$executeRawUnsafe(`PRAGMA foreign_keys = OFF`);
  const deletedCount = await prisma.$executeRawUnsafe(
    `DELETE FROM Comment WHERE id LIKE 'cm_demo_%'`
  );
  await prisma.$executeRawUnsafe(`PRAGMA foreign_keys = ON`);
  console.log(
    `Önceki tekdüze demo yorumlar temizlendi: ${deletedCount} kayıt`
  );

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
    },
  });

  // Mevcut korunmuş yorum sayılarını (seed + kullanıcı) oku
  const existingCounts = await prisma.comment.groupBy({
    by: ["movieId"],
    where: { parentId: null, isHidden: false },
    _count: { id: true },
  });
  const existingMap = new Map<number, number>(
    existingCounts.map((c) => [c.movieId, c._count.id])
  );

  const now = Date.now();
  const rootInserts: {
    id: string;
    movieId: number;
    userId: string;
    parentId: null;
    rating: number;
    content: string;
    isSpoiler: boolean;
    upvotesCount: number;
    isHidden: boolean;
    createdAt: Date;
    updatedAt: Date;
  }[] = [];

  const replyInserts: {
    id: string;
    movieId: number;
    userId: string;
    parentId: string;
    rating: null;
    content: string;
    isSpoiler: boolean;
    upvotesCount: number;
    isHidden: boolean;
    createdAt: Date;
    updatedAt: Date;
  }[] = [];

  const distHistogram = new Map<number, number>();

  for (const movie of movies) {
    const existing = existingMap.get(movie.id) ?? 0;
    const target = computeTargetRootComments(movie);
    const handcrafted = movie.imdbId ? HANDCRAFTED_REVIEWS[movie.imdbId] : undefined;
    const desiredTotal = handcrafted ? Math.max(target, handcrafted.length) : target;
    const needed = Math.max(0, desiredTotal - existing);

    distHistogram.set(
      existing + needed,
      (distHistogram.get(existing + needed) ?? 0) + 1
    );

    if (needed === 0) continue;

    const baseSeed = hashSeed(`m:${movie.id}`);
    const isShowcase =
      movie.dataSource === "CURATED" || movie.dataSource === "ENRICHED";

    // Her yorum için benzersiz kullanıcı seç
    const startUserOffset = baseSeed % userIds.length;
    const usedUserIndices = new Set<number>();

    for (let k = 0; k < needed; k++) {
      let uIdx = (startUserOffset + k * 5) % userIds.length;
      while (usedUserIndices.has(uIdx) && usedUserIndices.size < userIds.length) {
        uIdx = (uIdx + 1) % userIds.length;
      }
      usedUserIndices.add(uIdx);

      const commentId = `cm_demo_${movie.id}_${k}`;
      const daysAgo = 1 + ((baseSeed + k * 23) % 240);
      const createdAt = new Date(now - daysAgo * 86_400_000);

      const hc = handcrafted && k < handcrafted.length ? handcrafted[k] : undefined;
      const rating = hc
        ? hc.rating
        : computeReviewerRating(movie.imdbRating, baseSeed, k);
      const content = hc
        ? hc.content
        : generateRealisticReview(movie, k, rating);
      const isSpoiler = hc?.isSpoiler ?? false;

      // Popüler filmler ve yüksek puanlı yorumlar daha fazla faydalı oyu alır
      const voteScale = isShowcase
        ? movie.imdbVotes >= 300_000
          ? 28
          : movie.imdbVotes >= 80_000
            ? 16
            : 9
        : 4;
      const upvotesCount =
        k === 0 && isShowcase
          ? 3 + ((baseSeed + k * 7) % voteScale)
          : (baseSeed + k * 11) % voteScale;

      rootInserts.push({
        id: commentId,
        movieId: movie.id,
        userId: userIds[uIdx],
        parentId: null,
        rating,
        content,
        isSpoiler,
        upvotesCount,
        isHidden: false,
        createdAt,
        updatedAt: createdAt,
      });

      // El yapımı yanıt varsa veya popüler/yüksek puanlı filmlerde doğal tartışma yanıtları ekle
      const shouldAddReply =
        Boolean(hc?.reply) ||
        (isShowcase &&
          ((k === 0 && target >= 5 && (baseSeed + k) % 2 === 0) ||
            (k === 1 && target >= 8 && (baseSeed + k) % 3 === 0)));

      if (shouldAddReply) {
        const replyUserIdx = (uIdx + 3) % userIds.length;
        const replyDaysAgo = Math.max(0, daysAgo - 1 - ((baseSeed + k) % Math.max(1, Math.min(daysAgo, 10))));
        const replyDate = new Date(now - replyDaysAgo * 86_400_000);
        const replyText =
          hc?.reply ??
          (rating >= 8
            ? pick(REPLY_AGREE, baseSeed + k)
            : pick(REPLY_NUANCE, baseSeed + k));

        replyInserts.push({
          id: `cm_demo_rep_${movie.id}_${k}`,
          movieId: movie.id,
          userId: userIds[replyUserIdx],
          parentId: commentId,
          rating: null,
          content: replyText,
          isSpoiler: false,
          upvotesCount: (baseSeed + k * 3) % 7,
          isHidden: false,
          createdAt: replyDate,
          updatedAt: replyDate,
        });
      }
    }
  }

  console.log(
    `Eklenecek yeni yorum: ${rootInserts.length.toLocaleString("tr-TR")} kök + ${replyInserts.length.toLocaleString("tr-TR")} yanıt`
  );

  const chunkSize = 1000;
  for (let i = 0; i < rootInserts.length; i += chunkSize) {
    await prisma.comment.createMany({ data: rootInserts.slice(i, i + chunkSize) });
  }
  for (let i = 0; i < replyInserts.length; i += chunkSize) {
    await prisma.comment.createMany({ data: replyInserts.slice(i, i + chunkSize) });
  }

  // Tüm filmlerin commentCount ve communityRating istatistiklerini tek SQL ile güncelle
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

  const sortedDist = Array.from(distHistogram.entries()).sort((a, b) => a[0] - b[0]);
  console.log("Kök yorum sayısı dağılımı (yorum_sayısı: film_adedi):");
  console.log(" ", sortedDist.map(([c, n]) => `${c} yorum -> ${n}`).join(" | "));

  const finalTotal = await prisma.comment.count({ where: { isHidden: false } });
  const durationSec = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(
    `Tamamlandı (${durationSec} sn)! Toplam aktif yorum: ${finalTotal.toLocaleString("tr-TR")}`
  );
}

main()
  .catch((err) => {
    console.error("Yorum yeniden oluşturma hatası:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
