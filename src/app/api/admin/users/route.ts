import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

const roleSchema = z.object({
  userId: z.string().min(1),
  role: z.enum(["USER", "ADMIN"]),
});

export async function PATCH(request: NextRequest) {
  try {
    const admin = await getSessionUser();
    if (!admin || admin.role !== "ADMIN") {
      return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
    }

    const body = await request.json();
    const parsed = roleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Geçersiz rol bilgisi." }, { status: 400 });
    }

    if (parsed.data.userId === admin.id && parsed.data.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Kendi yönetici yetkinizi kaldıramazsınız." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({
      where: { id: parsed.data.userId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Üye bulunamadı." }, { status: 404 });
    }

    const updated = await prisma.user.update({
      where: { id: parsed.data.userId },
      data: { role: parsed.data.role },
      select: { id: true, username: true, role: true },
    });

    return NextResponse.json({
      user: updated,
      message: `@${updated.username} rolü ${
        updated.role === "ADMIN" ? "Yönetici" : "Üye"
      } olarak güncellendi.`,
    });
  } catch (error) {
    console.error("PATCH /api/admin/users error:", error);
    return NextResponse.json({ error: "Rol güncellenemedi." }, { status: 500 });
  }
}
