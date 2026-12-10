import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

const patchSchema = z.object({
  isHidden: z.boolean(),
});

async function recalculateMovieStats(movieId: number) {
  const [agg, totalCount] = await Promise.all([
    prisma.comment.aggregate({
      where: { movieId, parentId: null, isHidden: false, rating: { not: null } },
      _avg: { rating: true },
    }),
    prisma.comment.count({
      where: { movieId, parentId: null, isHidden: false },
    }),
  ]);

  await prisma.movieCache.update({
    where: { id: movieId },
    data: {
      communityRating: agg._avg.rating ? Number(agg._avg.rating.toFixed(1)) : 0,
      commentCount: totalCount,
    },
  });
}

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const admin = await getSessionUser();
    if (!admin || admin.role !== "ADMIN") {
      return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
    }

    const { id } = await context.params;
    const existing = await prisma.comment.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Yorum bulunamadı." }, { status: 404 });
    }

    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Geçersiz işlem." }, { status: 400 });
    }

    await prisma.comment.update({
      where: { id },
      data: { isHidden: parsed.data.isHidden },
    });

    await recalculateMovieStats(existing.movieId);

    return NextResponse.json({
      ok: true,
      isHidden: parsed.data.isHidden,
    });
  } catch (error) {
    console.error("PATCH /api/admin/comments/[id] error:", error);
    return NextResponse.json({ error: "Yorum güncellenemedi." }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const admin = await getSessionUser();
    if (!admin || admin.role !== "ADMIN") {
      return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
    }

    const { id } = await context.params;
    const existing = await prisma.comment.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Yorum bulunamadı." }, { status: 404 });
    }

    await prisma.comment.delete({ where: { id } });
    await recalculateMovieStats(existing.movieId);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/admin/comments/[id] error:", error);
    return NextResponse.json({ error: "Yorum silinemedi." }, { status: 500 });
  }
}
