import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: "Oy vermek için giriş yapmalısınız." },
        { status: 401 }
      );
    }

    const rate = checkRateLimit(`vote:${user.id}`, 30, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Çok fazla istek gönderdiniz. Biraz bekleyin." },
        { status: 429 }
      );
    }

    const { id: commentId } = await context.params;
    const comment = await prisma.comment.findUnique({
      where: { id: commentId },
      select: { id: true, upvotesCount: true },
    });
    if (!comment) {
      return NextResponse.json({ error: "Yorum bulunamadı." }, { status: 404 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.commentVote.findUnique({
        where: { commentId_userId: { commentId, userId: user.id } },
      });

      if (existing) {
        await tx.commentVote.delete({ where: { id: existing.id } });
        const current = await tx.comment.findUnique({
          where: { id: commentId },
          select: { upvotesCount: true },
        });
        const updated = await tx.comment.update({
          where: { id: commentId },
          data:
            current && current.upvotesCount > 0
              ? { upvotesCount: { decrement: 1 } }
              : { upvotesCount: 0 },
          select: { upvotesCount: true },
        });
        return { upvoted: false, upvotesCount: updated.upvotesCount };
      } else {
        await tx.commentVote.create({
          data: { commentId, userId: user.id },
        });
        const updated = await tx.comment.update({
          where: { id: commentId },
          data: { upvotesCount: { increment: 1 } },
          select: { upvotesCount: true },
        });
        return { upvoted: true, upvotesCount: updated.upvotesCount };
      }
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("POST /api/comments/[id]/vote error:", error);
    return NextResponse.json(
      { error: "Oy işlemi sırasında bir hata oluştu." },
      { status: 500 }
    );
  }
}
