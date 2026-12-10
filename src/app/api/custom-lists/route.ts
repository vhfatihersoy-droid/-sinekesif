import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { mapCacheToDTO } from "@/lib/services/movie-service";

const createListSchema = z.object({
  title: z.string().trim().min(2, "Liste adı en az 2 karakter olmalıdır.").max(80),
  description: z.string().trim().max(280).optional().default(""),
  isPublic: z.boolean().optional().default(true),
});

function slugifyTurkish(text: string): string {
  const map: Record<string, string> = {
    ç: "c",
    ğ: "g",
    ı: "i",
    İ: "i",
    ö: "o",
    ş: "s",
    ü: "u",
    Ç: "c",
    Ğ: "g",
    Ö: "o",
    Ş: "s",
    Ü: "u",
  };
  const replaced = text
    .split("")
    .map((ch) => map[ch] ?? ch)
    .join("")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const rand = Math.random().toString(36).slice(2, 7);
  return `${replaced || "liste"}-${rand}`;
}

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
    }

    const lists = await prisma.customList.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        items: {
          orderBy: { createdAt: "desc" },
          include: { movie: true },
        },
      },
    });

    return NextResponse.json({
      lists: lists.map((l) => ({
        id: l.id,
        slug: l.slug,
        title: l.title,
        description: l.description,
        isPublic: l.isPublic,
        createdAt: l.createdAt.toISOString(),
        movies: l.items.map((it) => mapCacheToDTO(it.movie)),
      })),
    });
  } catch (error) {
    console.error("GET /api/custom-lists error:", error);
    return NextResponse.json({ error: "Listeler alınamadı." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Liste oluşturmak için giriş yapmalısınız." }, { status: 401 });
    }

    const body = await request.json();
    const parsed = createListSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Geçersiz liste bilgileri." },
        { status: 400 }
      );
    }

    const count = await prisma.customList.count({ where: { userId: user.id } });
    if (count >= 25) {
      return NextResponse.json(
        { error: "En fazla 25 özel liste oluşturabilirsiniz." },
        { status: 400 }
      );
    }

    const created = await prisma.customList.create({
      data: {
        userId: user.id,
        slug: slugifyTurkish(parsed.data.title),
        title: parsed.data.title,
        description: parsed.data.description,
        isPublic: parsed.data.isPublic,
      },
    });

    return NextResponse.json(
      {
        list: {
          id: created.id,
          slug: created.slug,
          title: created.title,
          description: created.description,
          isPublic: created.isPublic,
          createdAt: created.createdAt.toISOString(),
          movies: [],
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/custom-lists error:", error);
    return NextResponse.json({ error: "Liste oluşturulamadı." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
    }

    const id = request.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Liste kimliği eksik." }, { status: 400 });
    }

    const existing = await prisma.customList.findUnique({ where: { id } });
    if (!existing || existing.userId !== user.id) {
      return NextResponse.json({ error: "Liste bulunamadı." }, { status: 404 });
    }

    await prisma.customList.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/custom-lists error:", error);
    return NextResponse.json({ error: "Liste silinemedi." }, { status: 500 });
  }
}
