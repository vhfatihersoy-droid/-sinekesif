interface RateEntry {
  timestamps: number[];
}

const store = new Map<string, RateEntry>();
const MAX_STORE_ENTRIES = 1000;

function pruneStaleEntries(now: number, maxAgeMs: number) {
  if (store.size <= MAX_STORE_ENTRIES) return;
  for (const [k, v] of store.entries()) {
    if (v.timestamps.length === 0 || now - v.timestamps[v.timestamps.length - 1] >= maxAgeMs) {
      store.delete(k);
    }
  }
}

/**
 * Basit kayan pencereli (sliding window) bellek içi rate limiter.
 */
export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  pruneStaleEntries(now, windowMs);
  const entry = store.get(key) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((t) => now - t < windowMs);

  if (entry.timestamps.length >= maxRequests) {
    const oldest = entry.timestamps[0];
    const retryAfterSec = Math.ceil((windowMs - (now - oldest)) / 1000);
    store.set(key, entry);
    return { allowed: false, retryAfterSec };
  }

  entry.timestamps.push(now);
  store.set(key, entry);
  return { allowed: true, retryAfterSec: 0 };
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "127.0.0.1";
}
