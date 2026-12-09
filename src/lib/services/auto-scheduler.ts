import { prisma } from "@/lib/db";
import { getApiSetting } from "@/lib/services/settings";
import { syncOfficialImdbDataset, isImdbSyncRunning } from "@/lib/services/imdb-sync";

const CHECK_INTERVAL_MS = 1000 * 60 * 60 * 6; // 6 saatte bir kontrol et
const SYNC_COOLDOWN_MS = 1000 * 60 * 60 * 24; // 24 saatte bir tam güncelleme yap

const globalForScheduler = globalThis as unknown as {
  imdbSchedulerStarted?: boolean;
};

async function runScheduledCheck() {
  try {
    if (isImdbSyncRunning()) return;

    const autoEnabledRaw = await getApiSetting("IMDB_AUTO_SYNC");
    const autoEnabled = autoEnabledRaw !== "false";
    if (!autoEnabled) return;

    const lastCompleted = await prisma.syncJob.findFirst({
      where: { status: "COMPLETED" },
      orderBy: { finishedAt: "desc" },
    });

    const lastTime = lastCompleted?.finishedAt?.getTime() ?? 0;
    if (Date.now() - lastTime < SYNC_COOLDOWN_MS) {
      return;
    }

    const currentYear = new Date().getFullYear();
    const yearFrom =
      parseInt((await getApiSetting("IMDB_SYNC_YEAR_FROM")) || "", 10) ||
      currentYear - 10;
    const yearTo =
      parseInt((await getApiSetting("IMDB_SYNC_YEAR_TO")) || "", 10) ||
      currentYear;
    const minVotes =
      parseInt((await getApiSetting("IMDB_SYNC_MIN_VOTES")) || "", 10) || 1000;

    console.log(
      `[SineKeşif Auto-Sync] IMDb resmi veri seti güncellemesi başlatılıyor (${yearFrom}-${yearTo}, minVotes=${minVotes})...`
    );

    const result = await syncOfficialImdbDataset({
      yearFrom,
      yearTo,
      minVotes,
      source: "AUTO_DAILY_SCHEDULER",
    });

    console.log(
      `[SineKeşif Auto-Sync] Tamamlandı: +${result.moviesInserted} yeni film, ${result.moviesUpdated} güncelleme (${result.durationSec} sn).`
    );
  } catch (err) {
    console.warn("[SineKeşif Auto-Sync] Kontrol atlandı veya hata oluştu:", err);
  }
}

export function startImdbAutoScheduler(): void {
  if (globalForScheduler.imdbSchedulerStarted) return;
  globalForScheduler.imdbSchedulerStarted = true;

  // Sunucu ayağa kalktıktan 2 dakika sonra ilk kontrolü yap, ardından her 6 saatte bir tekrarla
  const initialTimer = setTimeout(() => {
    void runScheduledCheck();
  }, 1000 * 60 * 2);
  initialTimer.unref?.();

  const interval = setInterval(() => {
    void runScheduledCheck();
  }, CHECK_INTERVAL_MS);
  interval.unref?.();
}
