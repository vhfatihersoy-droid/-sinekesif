import crypto from "node:crypto";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { MOCK_MOVIES } from "../src/lib/services/mock-movies";

const prisma = new PrismaClient();

async function main() {
  console.log("SineKeşif veritabanı başlangıç verileri yükleniyor...");

  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);

  for (const movie of MOCK_MOVIES) {
    await prisma.movieCache.upsert({
      where: { id: movie.id },
      create: {
        id: movie.id,
        imdbId: movie.imdbId,
        title: movie.title,
        originalTitle: movie.originalTitle,
        overview: movie.overview,
        releaseYear: movie.releaseYear,
        runtime: movie.runtime,
        posterUrl: movie.posterUrl,
        backdropUrl: movie.backdropUrl,
        genresJson: JSON.stringify(movie.genres),
        providersJson: JSON.stringify(movie.providers),
        castJson: JSON.stringify(movie.cast),
        director: movie.director,
        trailersJson: JSON.stringify(movie.trailers),
        imdbRating: movie.imdbRating,
        imdbVotes: movie.imdbVotes,
        tmdbRating: movie.tmdbRating,
        metacriticScore: movie.metacriticScore,
        communityRating: movie.communityRating,
        commentCount: 0,
        popularity: movie.popularity,
        moodTagsJson: JSON.stringify(movie.moodTags),
        audienceJson: JSON.stringify(movie.audience),
        similarIdsJson: JSON.stringify(movie.similarIds),
        expiresAt,
      },
      update: {
        posterUrl: movie.posterUrl,
        backdropUrl: movie.backdropUrl,
        trailersJson: JSON.stringify(movie.trailers),
        imdbRating: movie.imdbRating,
        imdbVotes: movie.imdbVotes,
        providersJson: JSON.stringify(movie.providers),
        expiresAt,
      },
    });
  }

  // Demo kullanıcılar — üretimde ENABLE_DEMO_ADMIN="true" verilmedikçe bilinen şifreli ADMIN açılmaz
  const allowDemoAdmin =
    process.env.NODE_ENV !== "production" ||
    process.env.ENABLE_DEMO_ADMIN === "true";
  const demoPassword = allowDemoAdmin
    ? "demo1234"
    : crypto.randomBytes(24).toString("hex");
  const passwordHash = await bcrypt.hash(demoPassword, 10);

  const demoUser = await prisma.user.upsert({
    where: { email: "sinefil@sinekesif.com" },
    create: {
      email: "sinefil@sinekesif.com",
      username: "SinefilElif",
      passwordHash,
      role: allowDemoAdmin ? "ADMIN" : "USER",
    },
    update: allowDemoAdmin ? { role: "ADMIN" } : {},
  });

  const secondUser = await prisma.user.upsert({
    where: { email: "kerem@sinekesif.com" },
    create: {
      email: "kerem@sinekesif.com",
      username: "KeremK",
      passwordHash,
      role: "USER",
    },
    update: {},
  });

  const thirdUser = await prisma.user.upsert({
    where: { email: "deniz@sinekesif.com" },
    create: {
      email: "deniz@sinekesif.com",
      username: "DenizY",
      passwordHash,
      role: "USER",
    },
    update: {},
  });

  const fourthUser = await prisma.user.upsert({
    where: { email: "mert@sinekesif.com" },
    create: {
      email: "mert@sinekesif.com",
      username: "MertCine",
      passwordHash,
      role: "USER",
    },
    update: {},
  });

  const fifthUser = await prisma.user.upsert({
    where: { email: "zeynep@sinekesif.com" },
    create: {
      email: "zeynep@sinekesif.com",
      username: "ZeynepFilm",
      passwordHash,
      role: "USER",
    },
    update: {},
  });

  const existingComments = await prisma.comment.count();
  if (existingComments === 0) {
    const c1 = await prisma.comment.create({
      data: {
        movieId: 157336,
        userId: demoUser.id,
        rating: 10,
        content:
          "Hans Zimmer'ın org tınılarıyla uzayın derinliği birleşince sinema tarihinin en etkileyici bilim kurgu deneyimlerinden biri ortaya çıkmış. Bilimsel danışmanlık sayesinde kara delik tasviri hâlâ büyüleyici.",
        isSpoiler: false,
        upvotesCount: 18,
      },
    });

    await prisma.comment.create({
      data: {
        movieId: 157336,
        userId: secondUser.id,
        parentId: c1.id,
        content:
          "Kesinlikle katılıyorum! Özellikle Miller gezegenindeki zaman genişlemesi sahnesinde her tik sesi gerçekten ürperticiydi.",
        isSpoiler: false,
        upvotesCount: 7,
      },
    });

    await prisma.comment.create({
      data: {
        movieId: 157336,
        userId: secondUser.id,
        rating: 9,
        content:
          "Cooper'ın beş boyutlu tesseract içinde kızı Murph'ün kitaplığındaki hayalet çıkması ve saatin saniyesiyle kuantum verisini aktarması tüylerimi diken diken etti.",
        isSpoiler: true,
        upvotesCount: 12,
      },
    });

    await prisma.comment.create({
      data: {
        movieId: 27205,
        userId: demoUser.id,
        rating: 9,
        content:
          "Katmanlı rüya kurgusu izleyiciyi bir saniye bile sıkmadan yüksek tempoda ilerliyor. Finaldeki topaç sahnesi yıllar geçse de tartışılmaya devam edecek.",
        isSpoiler: true,
        upvotesCount: 14,
      },
    });

    await prisma.comment.create({
      data: {
        movieId: 155,
        userId: secondUser.id,
        rating: 10,
        content:
          "Heath Ledger'ın Joker performansı süper kahraman sinemasını bambaşka bir seviyeye taşıdı. Sadece bir aksiyon filmi değil, harika bir suç gerilimi.",
        isSpoiler: false,
        upvotesCount: 25,
      },
    });

    await prisma.comment.create({
      data: {
        movieId: 496243,
        userId: demoUser.id,
        rating: 9,
        content:
          "Kara mizah ile sınıf eleştirisini bu kadar akıcı birleştiren başka bir film az bulunur. İlk yarıda gülümsetip ikinci yarıda nefes kesiyor.",
        isSpoiler: false,
        upvotesCount: 11,
      },
    });

    await prisma.comment.create({
      data: {
        movieId: 693134,
        userId: secondUser.id,
        rating: 9,
        content:
          "Dev ses tasarımı ve görüntü yönetmenliğiyle tam bir sinema şöleni. Kum solucanı sahnesi modern bilim kurgunun zirve anlarından.",
        isSpoiler: false,
        upvotesCount: 9,
      },
    });

    // Örnek izleme listesi kayıtları
    await prisma.userMovieList.createMany({
      data: [
        { userId: demoUser.id, movieId: 693134, listType: "WATCHLIST" },
        { userId: demoUser.id, movieId: 335984, listType: "WATCHLIST" },
        { userId: demoUser.id, movieId: 157336, listType: "FAVORITE" },
        { userId: demoUser.id, movieId: 157336, listType: "WATCHED" },
      ],
    });
  }

  // Ek topluluk incelemeleri (katalog zenginleştirmesi)
  const totalCommentsNow = await prisma.comment.count();
  if (totalCommentsNow < 15) {
    const extraReviews = [
      {
        movieId: 872585,
        userId: thirdUser.id,
        rating: 9,
        content:
          "Üç saatlik bir biyografinin nasıl bu kadar yüksek tansiyonlu bir gerilime dönüşebileceğinin ders kitabı gibi örneği. Ludwig Göransson'un müzikleri ve Trinity testi sahnesi nefes kesici.",
        isSpoiler: false,
        upvotesCount: 21,
      },
      {
        movieId: 1184918,
        userId: fifthUser.id,
        rating: 10,
        content:
          "Son yılların en dokunaklı animasyonu. Sadece çocuklar için değil; ebeveynlik, aidiyet ve empati üzerine yetişkinleri bile gözyaşlarına boğan tablo gibi bir görsel şölen.",
        isSpoiler: false,
        upvotesCount: 19,
      },
      {
        movieId: 244786,
        userId: fourthUser.id,
        rating: 10,
        content:
          "Son 15 dakikadaki konser sahnesi sinema tarihinin en gergin düellolarından biri. J.K. Simmons ekranı adeta domine ediyor.",
        isSpoiler: false,
        upvotesCount: 24,
      },
      {
        movieId: 263051,
        userId: thirdUser.id,
        rating: 9,
        content:
          "Haluk Bilginer ve Melisa Sözen arasındaki gece diyaloğu tek başına bir tiyatro başyapıtı. Kapadokya'nın karlı sessizliği karakterlerin vicdan hesaplaşmasını derinleştiriyor.",
        isSpoiler: false,
        upvotesCount: 16,
      },
      {
        movieId: 11324,
        userId: fourthUser.id,
        rating: 9,
        content:
          "İkinci kez izlediğinizde tüm diyalogların ve bakışların bambaşka bir anlama büründüğü nadir filmlerden. Scorsese atmosfer kurmada benzersiz.",
        isSpoiler: false,
        upvotesCount: 15,
      },
      {
        movieId: 11324,
        userId: fifthUser.id,
        rating: 9,
        content:
          "Finalde Teddy'nin 'Bir canavar olarak yaşamak mı, yoksa iyi bir adam olarak ölmek mi?' cümlesi aslında her şeyi hatırladığını ama bilerek lobotomiyi seçtiğini gösteriyor.",
        isSpoiler: true,
        upvotesCount: 22,
      },
      {
        movieId: 1233413,
        userId: fourthUser.id,
        rating: 9,
        content:
          "Müzik, dönem atmosferi ve korkuyu bu kadar özgün birleştiren çok az film gördüm. Özellikle müzik kulübündeki zamansız dans sahnesi yılın en iyi sinema anı.",
        isSpoiler: false,
        upvotesCount: 17,
      },
      {
        movieId: 974576,
        userId: thirdUser.id,
        rating: 8,
        content:
          "Kapalı kapılar ardındaki bir seçimi politik gerilim ustalık sınıfına çevirmişler. Ralph Fiennes'in sakin ama yıpranmış performansı muazzam.",
        isSpoiler: false,
        upvotesCount: 13,
      },
      {
        movieId: 361743,
        userId: fourthUser.id,
        rating: 9,
        content:
          "Gerçek uçak kokpitlerinde çekilen sahneler CGI yorgunluğuna ilaç gibi geldi. Hem nostaljiye saygılı hem de teknik olarak kusursuz bir aksiyon.",
        isSpoiler: false,
        upvotesCount: 20,
      },
      {
        movieId: 313369,
        userId: fifthUser.id,
        rating: 9,
        content:
          "Renk paleti, koreografi ve o unutulmaz son bakışma... Hayaller ve aşk arasındaki bedeli bundan daha zarif anlatan bir müzikal zor bulunur.",
        isSpoiler: false,
        upvotesCount: 18,
      },
      {
        movieId: 475557,
        userId: thirdUser.id,
        rating: 9,
        content:
          "Joaquin Phoenix'in beden dili ve gülüşündeki çaresizlik izleyiciyi içine çekiyor. Merdiven dansı sahnesi şimdiden sinema ikonu oldu.",
        isSpoiler: false,
        upvotesCount: 23,
      },
      {
        movieId: 129,
        userId: fifthUser.id,
        rating: 10,
        content:
          "Miyazaki'nin hayal gücü sınırsız. Her izleyişte yeni bir detay keşfediyorsun; tren sahnesindeki huzur ve hüzün benzersiz.",
        isSpoiler: false,
        upvotesCount: 19,
      },
      {
        movieId: 37165,
        userId: fourthUser.id,
        rating: 9,
        content:
          "1998'de sosyal medya çağını ve mahremiyetin şova dönüşmesini bu kadar isabetli öngörmesi inanılmaz. Jim Carrey'nin en olgun performanslarından.",
        isSpoiler: false,
        upvotesCount: 17,
      },
      {
        movieId: 530915,
        userId: thirdUser.id,
        rating: 9,
        content:
          "Tek plan hissi veren görüntü yönetmenliği sayesinde kendinizi siperlerin içinde yürüyormuş gibi hissediyorsunuz. Roger Deakins yine büyülemiş.",
        isSpoiler: false,
        upvotesCount: 14,
      },
    ];

    for (const rev of extraReviews) {
      await prisma.comment.create({ data: rev });
    }
  }

  // Yorum sayılarını ve topluluk puanlarını senkronize et
  const allMovies = await prisma.movieCache.findMany({ select: { id: true } });
  for (const m of allMovies) {
    const comments = await prisma.comment.findMany({
      where: { movieId: m.id, isHidden: false },
      select: { rating: true, parentId: true },
    });
    if (comments.length > 0) {
      const rated = comments.filter((c) => c.parentId === null && c.rating !== null);
      const avg =
        rated.length > 0
          ? Number(
              (rated.reduce((s, c) => s + (c.rating ?? 0), 0) / rated.length).toFixed(1)
            )
          : 0;
      await prisma.movieCache.update({
        where: { id: m.id },
        data: {
          commentCount: comments.length,
          ...(avg > 0 ? { communityRating: avg } : {}),
        },
      });
    }
  }

  // Örnek moderasyon bildirimi (Admin paneli önizlemesi için)
  const existingReports = await prisma.commentReport.count();
  if (existingReports === 0) {
    const sampleComment = await prisma.comment.findFirst({
      where: { isSpoiler: true },
      select: { id: true },
    });
    if (sampleComment) {
      await prisma.commentReport.upsert({
        where: {
          commentId_userId: {
            commentId: sampleComment.id,
            userId: demoUser.id,
          },
        },
        create: {
          commentId: sampleComment.id,
          userId: demoUser.id,
          reason: "Örnek moderasyon kaydı: Spoiler etiketi doğrulama talebi",
          status: "OPEN",
        },
        update: {},
      });
    }
  }

  console.log(`Toplam ${MOCK_MOVIES.length} film ve demo topluluk verileri hazır!`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
