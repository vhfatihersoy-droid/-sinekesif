import { NextResponse } from "next/server";
import { searchMoviesLive } from "@/lib/services/movie-service";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") ?? "").trim();
    if (q.length < 1) {
      return NextResponse.json({ items: [] });
    }
    const items = await searchMoviesLive(q);
    return NextResponse.json({ items });
  } catch (error) {
    console.error("GET /api/movies/search error:", error);
    return NextResponse.json(
      { error: "Arama sırasında bir hata oluştu." },
      { status: 500 }
    );
  }
}
