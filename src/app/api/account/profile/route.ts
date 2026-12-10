import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSessionUser, hashPassword, verifyPassword } from "@/lib/auth";
import { AVATAR_PRESETS } from "@/lib/avatar";

const updateProfileSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Kullanıcı adı en az 3 karakter olmalıdır.")
    .max(24, "Kullanıcı adı en fazla 24 karakter olabilir.")
    .regex(/^[a-zA-Z0-9_çğıöşüÇĞİÖŞÜ-]+$/, "Kullanıcı adı yalnızca harf, rakam, tire veya alt çizgi içerebilir.")
    .optional(),
  avatarUrl: z.string().max(120).nullable().optional(),
  annualGoal: z.number().int().min(1).max(500).optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Mevcut şifre gerekli."),
  newPassword: z.string().min(6, "Yeni şifre en az 6 karakter olmalıdır.").max(72),
});

export async function PATCH(request: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
    }

    const body = await request.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Geçersiz profil bilgisi." },
        { status: 400 }
      );
    }

    const { username, avatarUrl, annualGoal } = parsed.data;
    const updateData: { username?: string; avatarUrl?: string | null } = {};

    if (username && username !== session.username) {
      const taken = await prisma.user.findUnique({ where: { username } });
      if (taken && taken.id !== session.id) {
        return NextResponse.json(
          { error: "Bu kullanıcı adı başka bir üye tarafından kullanılıyor." },
          { status: 409 }
        );
      }
      updateData.username = username;
    }

    if (avatarUrl !== undefined) {
      const allowedPresets = new Set(AVATAR_PRESETS.map((p) => p.id));
      if (avatarUrl === null || avatarUrl === "" || allowedPresets.has(avatarUrl)) {
        updateData.avatarUrl = avatarUrl || null;
      } else {
        return NextResponse.json(
          { error: "Geçersiz avatar teması." },
          { status: 400 }
        );
      }
    }

    let updatedUser = session;
    if (Object.keys(updateData).length > 0) {
      updatedUser = await prisma.user.update({
        where: { id: session.id },
        data: updateData,
        select: {
          id: true,
          email: true,
          username: true,
          avatarUrl: true,
          role: true,
        },
      });
    }

    if (annualGoal !== undefined) {
      await prisma.appSetting.upsert({
        where: { key: `user_goal:${session.id}` },
        create: { key: `user_goal:${session.id}`, value: String(annualGoal) },
        update: { value: String(annualGoal) },
      });
    }

    return NextResponse.json({
      user: updatedUser,
      annualGoal,
      message: "Profil ayarların güncellendi.",
    });
  } catch (error) {
    console.error("PATCH /api/account/profile error:", error);
    return NextResponse.json(
      { error: "Profil güncellenemedi." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
    }

    const body = await request.json();
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Geçersiz şifre bilgisi." },
        { status: 400 }
      );
    }

    const userRow = await prisma.user.findUnique({ where: { id: session.id } });
    if (!userRow) {
      return NextResponse.json({ error: "Kullanıcı bulunamadı." }, { status: 404 });
    }

    const valid = await verifyPassword(parsed.data.currentPassword, userRow.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Mevcut şifreniz hatalı." },
        { status: 400 }
      );
    }

    const nextHash = await hashPassword(parsed.data.newPassword);
    await prisma.user.update({
      where: { id: session.id },
      data: { passwordHash: nextHash },
    });

    return NextResponse.json({ message: "Şifreniz başarıyla güncellendi!" });
  } catch (error) {
    console.error("POST /api/account/profile (password) error:", error);
    return NextResponse.json(
      { error: "Şifre güncellenemedi." },
      { status: 500 }
    );
  }
}
