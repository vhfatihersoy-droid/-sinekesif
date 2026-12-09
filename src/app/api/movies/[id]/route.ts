import { NextResponse } from "next/server";
import { getMovieById, getSimilarMovies } from "@/lib/services/movie-service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const movieId = parseInt(id, 10);
    if (!Number.isFinite(movieId) || movieId <= 0) {
      return NextResponse.json({ error: "Geçersiz film ID." }, { status: 400 });
    }

    const movie = await getMovieById(movieId);
    if (!movie) {
      return NextResponse.json({ error: "Film bulunamadı." }, { status: 404 });
    }

    const similar = await getSimilarMovies(movie);
    return NextResponse.json({ movie, similar });
  } catch (error) {
    console.error("GET /api/movies/[id] error:", error);
    return NextResponse.json(
      { error: "Film detayları alınamadı." },
      { status: 500 }
    );
  }
}
