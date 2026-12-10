import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getApiSetting } from "@/lib/services/settings";
import { isImdbSyncRunning } from "@/lib/services/imdb-sync";

const YEAR_BUCKET_DEFS = [
  { label: "2026", from: 2026, to: 2026 },
  { label: "2025", from: 2025, to: 2025 },
  { label: "2024", from: 2024, to: 2024 },
  { label: "2022–2023", from: 2022, to: 2023 },
  { label: "2020–2021", from: 2020, to: 2021 },
  { label: "2015–2019", from: 2015, to: 2019 },
  { label: "Klasikler (≤2014)", from: 1900, to: 2014 },
];

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Bu alana yalnızca yöneticiler erişebilir." },
        { status: 403 }
      );
    }

    const [
      movieCount,
      posterCount,
      trailerCount,
      commentedMovieCount,
      userCount,
      commentCount,
      openReportCount,
      customListCount,
      reports,
      recentComments,
      users,
      autoSyncRaw,
      syncYearFromRaw,
      syncYearToRaw,
      syncMinVotesRaw,
      syncJobs,
      ...bucketCounts
    ] = await Promise.all([
      prisma.movieCache.count(),
      prisma.movieCache.count({
        where: {
          posterUrl: { not: "" },
          dataSource: { in: ["CURATED", "ENRICHED", "TMDB"] },
        },
      }),
      prisma.movieCache.count({
        where: { trailersJson: { not: "[]" } },
      }),
      prisma.movieCache.count({
        where: { commentCount: { gt: 0 } },
      }),
      prisma.user.count(),
      prisma.comment.count({ where: { isHidden: false } }),
      prisma.commentReport.count({ where: { status: "OPEN" } }),
      prisma.customList.count(),
      prisma.commentReport.findMany({
        orderBy: { createdAt: "desc" },
        take: 30,
        include: {
          user: { select: { username: true } },
          comment: {
            select: {
              id: true,
              content: true,
              isSpoiler: true,
              isHidden: true,
              movieId: true,
              createdAt: true,
              user: { select: { username: true } },
              movie: { select: { title: true } },
            },
          },
        },
      }),
      prisma.comment.findMany({
        where: { parentId: null },
        orderBy: { createdAt: "desc" },
        take: 15,
        include: {
          user: { select: { username: true } },
          movie: { select: { id: true, title: true } },
        },
      }),
      prisma.user.findMany({
        orderBy: [{ role: "asc" }, { createdAt: "desc" }],
        select: {
          id: true,
          username: true,
          email: true,
          role: true,
          createdAt: true,
          _count: {
            select: {
              comments: true,
              movieLists: true,
              customLists: true,
            },
          },
        },
      }),
      getApiSetting("IMDB_AUTO_SYNC"),
      getApiSetting("IMDB_SYNC_YEAR_FROM"),
      getApiSetting("IMDB_SYNC_YEAR_TO"),
      getApiSetting("IMDB_SYNC_MIN_VOTES"),
      prisma.syncJob.findMany({
        orderBy: { startedAt: "desc" },
        take: 8,
      }),
      ...YEAR_BUCKET_DEFS.map((b) =>
        prisma.movieCache.count({
          where: {
            releaseYear: { gte: b.from, lte: b.to },
            posterUrl: { not: "" },
            dataSource: { in: ["CURATED", "ENRICHED", "TMDB"] },
          },
        })
      ),
    ]);

    const currentYear = new Date().getFullYear();

    return NextResponse.json({
      stats: {
        movieCount,
        userCount,
        commentCount,
        openReportCount,
      },
      catalogHealth: {
        posterCount,
        trailerCount,
        commentedMovieCount,
        customListCount,
        yearBuckets: YEAR_BUCKET_DEFS.map((b, idx) => ({
          label: b.label,
          count: bucketCounts[idx] ?? 0,
        })),
      },
      users: users.map((u) => ({
        id: u.id,
        username: u.username,
        email: u.email,
        role: u.role,
        createdAt: u.createdAt.toISOString(),
        commentsCount: u._count.comments,
        listsCount: u._count.movieLists,
        customListsCount: u._count.customLists,
      })),
      recentComments: recentComments.map((c) => ({
        id: c.id,
        content: c.content,
        rating: c.rating,
        isSpoiler: c.isSpoiler,
        isHidden: c.isHidden,
        upvotesCount: c.upvotesCount,
        createdAt: c.createdAt.toISOString(),
        authorUsername: c.user.username,
        movieId: c.movie.id,
        movieTitle: c.movie.title,
      })),
      imdbSync: {
        autoSyncEnabled: autoSyncRaw !== "false",
        yearFrom: parseInt(syncYearFromRaw || "", 10) || currentYear - 10,
        yearTo: parseInt(syncYearToRaw || "", 10) || currentYear,
        minVotes: parseInt(syncMinVotesRaw || "", 10) || 1000,
        isRunning: isImdbSyncRunning(),
        jobs: syncJobs.map((j) => ({
          id: j.id,
          source: j.source,
          status: j.status,
          yearFrom: j.yearFrom,
          yearTo: j.yearTo,
          minVotes: j.minVotes,
          moviesScanned: j.moviesScanned,
          moviesInserted: j.moviesInserted,
          moviesUpdated: j.moviesUpdated,
          errorMessage: j.errorMessage,
          startedAt: j.startedAt.toISOString(),
          finishedAt: j.finishedAt ? j.finishedAt.toISOString() : null,
        })),
      },
      reports: reports.map((r) => ({
        id: r.id,
        reason: r.reason,
        status: r.status,
        createdAt: r.createdAt.toISOString(),
        reporterUsername: r.user.username,
        comment: {
          id: r.comment.id,
          content: r.comment.content,
          isSpoiler: r.comment.isSpoiler,
          isHidden: r.comment.isHidden,
          movieId: r.comment.movieId,
          movieTitle: r.comment.movie.title,
          authorUsername: r.comment.user.username,
          createdAt: r.comment.createdAt.toISOString(),
        },
      })),
    });
  } catch (error) {
    console.error("GET /api/admin/overview error:", error);
    return NextResponse.json(
      { error: "Yönetim verileri alınamadı." },
      { status: 500 }
    );
  }
}
