import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { setApiSetting, getApiSetting, maskApiKey } from "@/lib/services/settings";
import { testTmdbConnection } from "@/lib/services/tmdb";
import { testOmdbConnection } from "@/lib/services/omdb";

const settingsSchema = z.object({
  tmdbApiKey: z.string().max(200).optional(),
  omdbApiKey: z.string().max(200).optional(),
  testOnly: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
    }

    const body = await request.json();
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Geçersiz ayar verisi." }, { status: 400 });
    }

    const { tmdbApiKey, omdbApiKey, testOnly } = parsed.data;

    if (!testOnly) {
      if (tmdbApiKey !== undefined) {
        await setApiSetting("TMDB_API_KEY", tmdbApiKey);
      }
      if (omdbApiKey !== undefined) {
        await setApiSetting("OMDB_API_KEY", omdbApiKey);
      }
    }

    const activeTmdb = tmdbApiKey !== undefined ? tmdbApiKey.trim() : await getApiSetting("TMDB_API_KEY");
    const activeOmdb = omdbApiKey !== undefined ? omdbApiKey.trim() : await getApiSetting("OMDB_API_KEY");

    const [tmdbOk, omdbOk] = await Promise.all([
      activeTmdb.length > 5 ? testTmdbConnection(activeTmdb) : Promise.resolve(false),
      activeOmdb.length > 3 ? testOmdbConnection(activeOmdb) : Promise.resolve(false),
    ]);

    return NextResponse.json({
      ok: true,
      tmdbConfigured: activeTmdb.length > 5,
      tmdbConnected: tmdbOk,
      tmdbMasked: maskApiKey(activeTmdb),
      omdbConfigured: activeOmdb.length > 3,
      omdbConnected: omdbOk,
      omdbMasked: maskApiKey(activeOmdb),
      message: testOnly
        ? "Bağlantı testi tamamlandı."
        : "API ayarları güvenle sunucu tarafında kaydedildi.",
    });
  } catch (error) {
    console.error("POST /api/admin/settings error:", error);
    return NextResponse.json(
      { error: "Ayarlar kaydedilirken hata oluştu." },
      { status: 500 }
    );
  }
}
