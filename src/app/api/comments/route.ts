import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { createCommentSchema } from "@/lib/validators";
import { checkRateLimit } from "@/lib/rate-limit";
import { recalculateMovieCommunityStats } from "@/lib/services/movie-service";
import type { CommentDTO } from "@/types/movie";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const movieId = parseInt(searchParams.get("movieId") ?? "0", 10);
    const sort = searchParams.get("sort") ?? "helpful";

    if (!Number.isFinite(movieId) || movieId <= 0) {
      return NextResponse.json({ error: "Geçersiz film ID." }, { status: 400 });
    }

    const sessionUser = await getSessionUser();

    const orderBy =
      sort === "newest"
        ? [{ createdAt: "desc" as const }]
        : sort === "highest"
          ? [{ rating: "desc" as const }, { upvotesCount: "desc" as const }]
          : sort === "lowest"
            ? [{ rating: "asc" as const }, { createdAt: "desc" as const }]
            : [{ upvotesCount: "desc" as const }, { createdAt: "desc" as const }];

    const rootComments = await prisma.comment.findMany({
      where: { movieId, parentId: null, isHidden: false },
      orderBy,
      include: {
        user: { select: { id: true, username: true, avatarUrl: true } },
        votes: sessionUser
          ? { where: { userId: sessionUser.id }, select: { id: true } }
          : false,
        replies: {
          where: { isHidden: false },
          orderBy: { createdAt: "asc" },
          include: {
            user: { select: { id: true, username: true, avatarUrl: true } },
            votes: sessionUser
              ? { where: { userId: sessionUser.id }, select: { id: true } }
              : false,
          },
        },
      },
    });

    const formatted: CommentDTO[] = rootComments.map((c) => ({
      id: c.id,
      movieId: c.movieId,
      parentId: c.parentId,
      rating: c.rating,
      content: c.content,
      isSpoiler: c.isSpoiler,
      upvotesCount: c.upvotesCount,
      userHasUpvoted: Array.isArray(c.votes) && c.votes.length > 0,
      createdAt: c.createdAt.toISOString(),
      user: c.user,
      replies: c.replies.map((r) => ({
        id: r.id,
        movieId: r.movieId,
        parentId: r.parentId,
        rating: r.rating,
        content: r.content,
        isSpoiler: r.isSpoiler,
        upvotesCount: r.upvotesCount,
        userHasUpvoted: Array.isArray(r.votes) && r.votes.length > 0,
        createdAt: r.createdAt.toISOString(),
        user: r.user,
        replies: [],
      })),
    }));

    return NextResponse.json({ comments: formatted });
  } catch (error) {
    console.error("GET /api/comments error:", error);
    return NextResponse.json(
      { error: "Yorumlar yüklenirken bir hata oluştu." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: "Yorum yazmak için giriş yapmalısınız." },
        { status: 401 }
      );
    }

    const rate = checkRateLimit(`comment:${user.id}`, 8, 60_000 * 5);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Çok hızlı yorum gönderiyorsunuz. ${rate.retryAfterSec} sn sonra tekrar deneyin.` },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = createCommentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Geçersiz yorum verisi." },
        { status: 400 }
      );
    }

    const { movieId, parentId, rating, content, isSpoiler } = parsed.data;

    const movieExists = await prisma.movieCache.findUnique({
      where: { id: movieId },
      select: { id: true },
    });
    if (!movieExists) {
      return NextResponse.json({ error: "Film bulunamadı." }, { status: 404 });
    }

    if (parentId) {
      const parent = await prisma.comment.findUnique({
        where: { id: parentId },
        select: { id: true, movieId: true, parentId: true },
      });
      if (!parent || parent.movieId !== movieId || parent.parentId !== null) {
        return NextResponse.json(
          { error: "Yanıt verilecek geçerli bir yorum bulunamadı." },
          { status: 400 }
        );
      }
    }

    const created = await prisma.comment.create({
      data: {
        movieId,
        userId: user.id,
        parentId: parentId ?? null,
        rating: parentId ? null : (rating ?? null),
        content,
        isSpoiler,
      },
      include: {
        user: { select: { id: true, username: true, avatarUrl: true } },
      },
    });

    await recalculateMovieCommunityStats(movieId);

    const dto: CommentDTO = {
      id: created.id,
      movieId: created.movieId,
      parentId: created.parentId,
      rating: created.rating,
      content: created.content,
      isSpoiler: created.isSpoiler,
      upvotesCount: created.upvotesCount,
      userHasUpvoted: false,
      createdAt: created.createdAt.toISOString(),
      user: created.user,
      replies: [],
    };

    return NextResponse.json({ comment: dto }, { status: 201 });
  } catch (error) {
    console.error("POST /api/comments error:", error);
    return NextResponse.json(
      { error: "Yorum kaydedilirken bir hata oluştu." },
      { status: 500 }
    );
  }
}
