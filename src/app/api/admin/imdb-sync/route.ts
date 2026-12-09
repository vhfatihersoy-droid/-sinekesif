import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { setApiSetting } from "@/lib/services/settings";
import {
  syncOfficialImdbDataset,
  isImdbSyncRunning,
} from "@/lib/services/imdb-sync";

const imdbSyncBodySchema = z.object({
  yearFrom: z.number().int().min(1950).max(2030).optional(),
  yearTo: z.number().int().min(1950).max(2030).optional(),
  minVotes: z.number().int().min(50).max(500000).optional(),
  autoSync: z.boolean().optional(),
  savePreferencesOnly: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const parsed = imdbSyncBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Geçersiz IMDb senkronizasyon parametreleri." },
        { status: 400 }
      );
    }

    const { yearFrom, yearTo, minVotes, autoSync, savePreferencesOnly } =
      parsed.data;

    if (autoSync !== undefined) {
      await setApiSetting("IMDB_AUTO_SYNC", autoSync ? "true" : "false");
    }
    if (yearFrom !== undefined) {
      await setApiSetting("IMDB_SYNC_YEAR_FROM", String(yearFrom));
    }
    if (yearTo !== undefined) {
      await setApiSetting("IMDB_SYNC_YEAR_TO", String(yearTo));
    }
    if (minVotes !== undefined) {
      await setApiSetting("IMDB_SYNC_MIN_VOTES", String(minVotes));
    }

    if (savePreferencesOnly) {
      return NextResponse.json({
        ok: true,
        message: "Otomatik IMDb güncelleme ayarları kaydedildi.",
      });
    }

    if (isImdbSyncRunning()) {
      return NextResponse.json(
        { error: "Şu an devam eden bir IMDb senkronizasyonu zaten var." },
        { status: 409 }
      );
    }

    const result = await syncOfficialImdbDataset({
      yearFrom: yearFrom ?? 2016,
      yearTo: yearTo ?? new Date().getFullYear(),
      minVotes: minVotes ?? 1000,
      source: "ADMIN_MANUAL_SYNC",
    });

    return NextResponse.json({
      ok: true,
      result,
      message: `IMDb resmi veri seti eşitlendi (${result.durationSec} sn): +${result.moviesInserted} yeni film, ${result.moviesUpdated} güncellenen film.`,
    });
  } catch (error) {
    console.error("POST /api/admin/imdb-sync error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "IMDb senkronizasyonu başarısız oldu.",
      },
      { status: 500 }
    );
  }
}
