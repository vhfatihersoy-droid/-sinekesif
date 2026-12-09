import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { recalculateMovieCommunityStats } from "@/lib/services/movie-service";

const actionSchema = z.object({
  action: z.enum(["HIDE_COMMENT", "RESTORE_COMMENT", "DISMISS_REPORT"]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Geçersiz moderasyon işlemi." }, { status: 400 });
    }

    const report = await prisma.commentReport.findUnique({
      where: { id },
      include: { comment: { select: { id: true, movieId: true } } },
    });
    if (!report) {
      return NextResponse.json({ error: "Bildirim bulunamadı." }, { status: 404 });
    }

    if (parsed.data.action === "HIDE_COMMENT") {
      await prisma.comment.update({
        where: { id: report.comment.id },
        data: { isHidden: true },
      });
      await prisma.commentReport.update({
        where: { id },
        data: { status: "RESOLVED" },
      });
      await recalculateMovieCommunityStats(report.comment.movieId);
    } else if (parsed.data.action === "RESTORE_COMMENT") {
      await prisma.comment.update({
        where: { id: report.comment.id },
        data: { isHidden: false },
      });
      await prisma.commentReport.update({
        where: { id },
        data: { status: "DISMISSED" },
      });
      await recalculateMovieCommunityStats(report.comment.movieId);
    } else {
      await prisma.commentReport.update({
        where: { id },
        data: { status: "DISMISSED" },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("PATCH /api/admin/reports/[id] error:", error);
    return NextResponse.json(
      { error: "Moderasyon işlemi uygulanamadı." },
      { status: 500 }
    );
  }
}
