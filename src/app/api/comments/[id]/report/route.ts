import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { reportCommentSchema } from "@/lib/validators";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: "Bildirim göndermek için giriş yapmalısınız." },
        { status: 401 }
      );
    }

    const rate = checkRateLimit(`report:${user.id}`, 10, 60_000 * 10);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Çok fazla bildirim gönderdiniz." },
        { status: 429 }
      );
    }

    const { id: commentId } = await context.params;
    const body = await request.json();
    const parsed = reportCommentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Geçersiz bildirim." },
        { status: 400 }
      );
    }

    const comment = await prisma.comment.findUnique({
      where: { id: commentId },
      select: { id: true },
    });
    if (!comment) {
      return NextResponse.json({ error: "Yorum bulunamadı." }, { status: 404 });
    }

    await prisma.commentReport.upsert({
      where: { commentId_userId: { commentId, userId: user.id } },
      create: {
        commentId,
        userId: user.id,
        reason: parsed.data.reason,
      },
      update: {
        reason: parsed.data.reason,
      },
    });

    return NextResponse.json({
      ok: true,
      message: "Bildiriminiz moderasyon ekibine iletildi.",
    });
  } catch (error) {
    console.error("POST /api/comments/[id]/report error:", error);
    return NextResponse.json(
      { error: "Bildirim gönderilemedi." },
      { status: 500 }
    );
  }
}
