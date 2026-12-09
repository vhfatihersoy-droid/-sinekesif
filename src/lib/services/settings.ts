import { prisma } from "@/lib/db";

export type SettingKey =
  | "TMDB_API_KEY"
  | "OMDB_API_KEY"
  | "IMDB_AUTO_SYNC"
  | "IMDB_SYNC_MIN_VOTES"
  | "IMDB_SYNC_YEAR_FROM"
  | "IMDB_SYNC_YEAR_TO";

/**
 * Sunucu tarafında önce veritabanındaki AppSetting kaydına, yoksa .env değişkenine bakar.
 * API anahtarları asla istemciye açık metin olarak dönülmez.
 */
export async function getApiSetting(key: SettingKey): Promise<string> {
  try {
    const row = await prisma.appSetting.findUnique({ where: { key } });
    if (row && row.value.trim().length > 0) {
      return row.value.trim();
    }
  } catch {
    // Tablo henüz oluşturulmadıysa .env fallback
  }
  return (process.env[key] ?? "").trim();
}

export async function setApiSetting(key: SettingKey, value: string): Promise<void> {
  const cleaned = value.trim();
  if (!cleaned) {
    await prisma.appSetting.deleteMany({ where: { key } });
    return;
  }
  await prisma.appSetting.upsert({
    where: { key },
    create: { key, value: cleaned },
    update: { value: cleaned },
  });
}

export function maskApiKey(key: string): string | null {
  if (!key || key.length < 4) return null;
  if (key.length <= 8) return `${key.slice(0, 2)}••••${key.slice(-2)}`;
  return `${key.slice(0, 4)}••••••••${key.slice(-4)}`;
}
