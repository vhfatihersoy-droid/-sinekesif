import { NextResponse } from "next/server";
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

    const recommendations = await recommendForWizard(parsed.data);
    return NextResponse.json({ recommendations });
  } catch (error) {
    console.error("POST /api/recommend error:", error);
    return NextResponse.json(
      { error: "Öneriler hesaplanırken bir hata oluştu." },
      { status: 500 }
    );
  }
}
