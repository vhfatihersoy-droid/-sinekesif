import { NextResponse } from "next/server";
import { resolveAndCacheMovieTrailers } from "@/lib/services/trailer-resolver";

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

    const trailers = await resolveAndCacheMovieTrailers(movieId);
    return NextResponse.json({ trailers });
  } catch (error) {
    console.error("GET /api/movies/[id]/trailer error:", error);
    return NextResponse.json(
      { error: "Fragman bulunamadı.", trailers: [] },
      { status: 500 }
    );
  }
}
