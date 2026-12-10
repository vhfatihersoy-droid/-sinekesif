import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

const editCommentSchema = z.object({
  content: z.string().trim().min(3, "Yorum en az 3 karakter olmalıdır.").max(2000),
  rating: z.number().int().min(1).max(10).nullable().optional(),
  isSpoiler: z.boolean().optional(),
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
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
    }

    const { id } = await context.params;
    const existing = await prisma.comment.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Yorum bulunamadı." }, { status: 404 });
    }
    if (existing.userId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Bu yorumu düzenleme yetkiniz yok." }, { status: 403 });
    }

    const body = await request.json();
    const parsed = editCommentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Geçersiz yorum verisi." },
        { status: 400 }
      );
    }

    const updated = await prisma.comment.update({
      where: { id },
      data: {
        content: parsed.data.content,
        ...(parsed.data.rating !== undefined ? { rating: parsed.data.rating } : {}),
        ...(parsed.data.isSpoiler !== undefined ? { isSpoiler: parsed.data.isSpoiler } : {}),
      },
    });

    await recalculateMovieStats(existing.movieId);

    return NextResponse.json({
      comment: {
        id: updated.id,
        content: updated.content,
        rating: updated.rating,
        isSpoiler: updated.isSpoiler,
      },
    });
  } catch (error) {
    console.error("PATCH /api/comments/[id] error:", error);
    return NextResponse.json({ error: "Yorum güncellenemedi." }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
    }

    const { id } = await context.params;
    const existing = await prisma.comment.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Yorum bulunamadı." }, { status: 404 });
    }
    if (existing.userId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Bu yorumu silme yetkiniz yok." }, { status: 403 });
    }

    await prisma.comment.delete({ where: { id } });
    await recalculateMovieStats(existing.movieId);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/comments/[id] error:", error);
    return NextResponse.json({ error: "Yorum silinemedi." }, { status: 500 });
  }
}
