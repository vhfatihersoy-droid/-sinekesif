import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { mapCacheToDTO } from "@/lib/services/movie-service";

export async function GET() {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
    }

    const [userRow, lists, comments, customListsCount, goalSetting] =
      await Promise.all([
        prisma.user.findUnique({
          where: { id: session.id },
          select: {
            id: true,
            email: true,
            username: true,
            avatarUrl: true,
            role: true,
            createdAt: true,
          },
        }),
        prisma.userMovieList.findMany({
          where: { userId: session.id },
          orderBy: { createdAt: "desc" },
          include: { movie: true },
        }),
        prisma.comment.findMany({
          where: { userId: session.id, parentId: null, isHidden: false },
          orderBy: { createdAt: "desc" },
          take: 100,
          include: {
            movie: {
              select: {
                id: true,
                title: true,
                releaseYear: true,
                posterUrl: true,
                imdbRating: true,
              },
            },
          },
        }),
        prisma.customList.count({ where: { userId: session.id } }),
        prisma.appSetting.findUnique({ where: { key: `user_goal:${session.id}` } }),
      ]);

    if (!userRow) {
      return NextResponse.json({ error: "Kullanıcı bulunamadı." }, { status: 404 });
    }

    const totalUpvotesReceived = comments.reduce(
      (sum, c) => sum + (c.upvotesCount ?? 0),
      0
    );

    const parsedGoal = parseInt(goalSetting?.value ?? "30", 10);
    const annualGoal = Number.isFinite(parsedGoal) && parsedGoal > 0 ? parsedGoal : 30;

    return NextResponse.json({
      user: {
        ...userRow,
        createdAt: userRow.createdAt.toISOString(),
      },
      lists: lists.map((l) => ({
        listType: l.listType,
        createdAt: l.createdAt.toISOString(),
        movie: mapCacheToDTO(l.movie),
      })),
      comments: comments.map((c) => ({
        id: c.id,
        movieId: c.movieId,
        rating: c.rating,
        content: c.content,
        isSpoiler: c.isSpoiler,
        upvotesCount: c.upvotesCount,
        createdAt: c.createdAt.toISOString(),
        movie: c.movie,
      })),
      customListsCount,
      totalUpvotesReceived,
      annualGoal,
    });
  } catch (error) {
    console.error("GET /api/account/overview error:", error);
    return NextResponse.json(
      { error: "Üye paneli verileri yüklenemedi." },
      { status: 500 }
    );
  }
}
