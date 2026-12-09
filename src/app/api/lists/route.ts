import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { toggleListSchema } from "@/lib/validators";
import { mapCacheToDTO } from "@/lib/services/movie-service";

export async function GET(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ items: [], map: {} });
    }

    const { searchParams } = new URL(request.url);
    const listType = searchParams.get("listType");

    const rows = await prisma.userMovieList.findMany({
      where: {
        userId: user.id,
        ...(listType ? { listType } : {}),
      },
      include: { movie: true },
      orderBy: { createdAt: "desc" },
    });

    const map: Record<number, string[]> = {};
    for (const r of rows) {
      if (!map[r.movieId]) map[r.movieId] = [];
      map[r.movieId].push(r.listType);
    }

    return NextResponse.json({
      items: rows.map((r) => ({
        listType: r.listType,
        createdAt: r.createdAt.toISOString(),
        movie: mapCacheToDTO(r.movie),
      })),
      map,
    });
  } catch (error) {
    console.error("GET /api/lists error:", error);
    return NextResponse.json(
      { error: "Listeler alınamadı." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: "Listeye eklemek için giriş yapmalısınız." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = toggleListSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Geçersiz liste isteği." },
        { status: 400 }
      );
    }

    const { movieId, listType } = parsed.data;

    const movieExists = await prisma.movieCache.findUnique({
      where: { id: movieId },
      select: { id: true },
    });
    if (!movieExists) {
      return NextResponse.json({ error: "Film bulunamadı." }, { status: 404 });
    }

    const existing = await prisma.userMovieList.findUnique({
      where: {
        userId_movieId_listType: { userId: user.id, movieId, listType },
      },
    });

    if (existing) {
      await prisma.userMovieList.delete({ where: { id: existing.id } });
      return NextResponse.json({ active: false, listType, movieId });
    } else {
      await prisma.userMovieList.create({
        data: { userId: user.id, movieId, listType },
      });
      return NextResponse.json({ active: true, listType, movieId });
    }
  } catch (error) {
    console.error("POST /api/lists error:", error);
    return NextResponse.json(
      { error: "Liste güncellenemedi." },
      { status: 500 }
    );
  }
}
