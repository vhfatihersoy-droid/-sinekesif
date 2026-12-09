import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getApiSetting, maskApiKey } from "@/lib/services/settings";
import { isImdbSyncRunning } from "@/lib/services/imdb-sync";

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
      userCount,
      commentCount,
      openReportCount,
      reports,
      tmdbKey,
      omdbKey,
      autoSyncRaw,
      syncYearFromRaw,
      syncYearToRaw,
      syncMinVotesRaw,
      syncJobs,
    ] = await Promise.all([
      prisma.movieCache.count(),
      prisma.user.count(),
      prisma.comment.count({ where: { isHidden: false } }),
      prisma.commentReport.count({ where: { status: "OPEN" } }),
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
      getApiSetting("TMDB_API_KEY"),
      getApiSetting("OMDB_API_KEY"),
      getApiSetting("IMDB_AUTO_SYNC"),
      getApiSetting("IMDB_SYNC_YEAR_FROM"),
      getApiSetting("IMDB_SYNC_YEAR_TO"),
      getApiSetting("IMDB_SYNC_MIN_VOTES"),
      prisma.syncJob.findMany({
        orderBy: { startedAt: "desc" },
        take: 8,
      }),
    ]);

    const currentYear = new Date().getFullYear();

    return NextResponse.json({
      stats: {
        movieCount,
        userCount,
        commentCount,
        openReportCount,
      },
      apiStatus: {
        tmdbConfigured: tmdbKey.length > 5,
        tmdbMasked: maskApiKey(tmdbKey),
        omdbConfigured: omdbKey.length > 3,
        omdbMasked: maskApiKey(omdbKey),
      },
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
