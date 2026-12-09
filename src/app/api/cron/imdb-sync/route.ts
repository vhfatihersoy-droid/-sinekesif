import { NextResponse } from "next/server";
import { getApiSetting } from "@/lib/services/settings";
import {
  syncOfficialImdbDataset,
  isImdbSyncRunning,
} from "@/lib/services/imdb-sync";

function isAuthorized(request: Request): boolean {
  const expected = (process.env.CRON_SECRET ?? "").trim();
  if (!expected) return false;
  const authHeader = request.headers.get("authorization") ?? "";
  const url = new URL(request.url);
  const querySecret = url.searchParams.get("secret") ?? "";
  return authHeader === `Bearer ${expected}` || querySecret === expected;
}

async function handleCronSync(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Yetkisiz cron isteği." }, { status: 401 });
  }

  if (isImdbSyncRunning()) {
    return NextResponse.json({
      ok: true,
      skipped: true,
      message: "Senkronizasyon zaten çalışıyor.",
    });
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

  const result = await syncOfficialImdbDataset({
    yearFrom,
    yearTo,
    minVotes,
    source: "CRON_WEBHOOK",
  });

  return NextResponse.json({ ok: true, result });
}

export async function POST(request: Request) {
  return handleCronSync(request);
}

export async function GET(request: Request) {
  return handleCronSync(request);
}
