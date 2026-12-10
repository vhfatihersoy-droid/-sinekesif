import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { mapCacheToDTO } from "@/lib/services/movie-service";

const movieBodySchema = z.object({
  movieId: z.number().int().positive(),
});

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
    }

    const { id: listId } = await context.params;
    const list = await prisma.customList.findUnique({ where: { id: listId } });
    if (!list || list.userId !== user.id) {
      return NextResponse.json({ error: "Liste bulunamadı." }, { status: 404 });
    }

    const body = await request.json();
    const parsed = movieBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Geçersiz film ID." }, { status: 400 });
    }

    const movie = await prisma.movieCache.findUnique({
      where: { id: parsed.data.movieId },
    });
    if (!movie) {
      return NextResponse.json({ error: "Film bulunamadı." }, { status: 404 });
    }

    await prisma.customListItem.upsert({
      where: {
        listId_movieId: { listId, movieId: parsed.data.movieId },
      },
      create: {
        listId,
        movieId: parsed.data.movieId,
      },
      update: {},
    });

    return NextResponse.json({ ok: true, movie: mapCacheToDTO(movie) });
  } catch (error) {
    console.error("POST /api/custom-lists/[id]/movies error:", error);
    return NextResponse.json({ error: "Film listeye eklenemedi." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
    }

    const { id: listId } = await context.params;
    const list = await prisma.customList.findUnique({ where: { id: listId } });
    if (!list || list.userId !== user.id) {
      return NextResponse.json({ error: "Liste bulunamadı." }, { status: 404 });
    }

    const movieId = parseInt(request.nextUrl.searchParams.get("movieId") ?? "", 10);
    if (!Number.isFinite(movieId)) {
      return NextResponse.json({ error: "Geçersiz film ID." }, { status: 400 });
    }

    await prisma.customListItem.deleteMany({
      where: { listId, movieId },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/custom-lists/[id]/movies error:", error);
    return NextResponse.json({ error: "Film listeden çıkarılamadı." }, { status: 500 });
  }
}
