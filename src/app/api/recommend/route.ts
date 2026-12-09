import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { wizardSchema } from "@/lib/validators";
import { recommendForWizard } from "@/lib/services/movie-service";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = wizardSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Geçersiz tercihler." },
        { status: 400 }
      );
    }

    const excludeSet = new Set<number>(parsed.data.excludeIds);

    // Oturum açık kullanıcı "İzlediklerimi hariç tut" seçtiyse WATCHED listesini otomatik çıkar
    if (parsed.data.excludeWatched) {
      const user = await getSessionUser();
      if (user) {
        const watched = await prisma.userMovieList.findMany({
          where: { userId: user.id, listType: "WATCHED" },
          select: { movieId: true },
        });
        for (const w of watched) excludeSet.add(w.movieId);
      }
    }

    const result = await recommendForWizard({
      ...parsed.data,
      excludeIds: Array.from(excludeSet),
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("POST /api/recommend error:", error);
    return NextResponse.json(
      { error: "Öneriler hesaplanırken bir hata oluştu." },
      { status: 500 }
    );
  }
}
