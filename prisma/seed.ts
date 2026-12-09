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

  // Demo kullanıcılar
  const passwordHash = await bcrypt.hash("demo1234", 10);

  const demoUser = await prisma.user.upsert({
    where: { email: "sinefil@sinekesif.com" },
    create: {
      email: "sinefil@sinekesif.com",
      username: "SinefilElif",
      passwordHash,
      role: "ADMIN",
    },
    update: {
      role: "ADMIN",
    },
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
