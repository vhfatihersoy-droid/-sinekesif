import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export function isPostgresDatabase(): boolean {
  const configured = (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    ""
  ).trim();
  return (
    configured.startsWith("postgres://") ||
    configured.startsWith("postgresql://")
  );
}

function hydrateSqliteFromSnapshot(targetPath: string): boolean {
  if (fs.existsSync(targetPath)) return true;

  const snapshotGz = path.join(process.cwd(), "prisma", "catalog-snapshot.db.gz");
  const bundledDb = path.join(process.cwd(), "prisma", "vercel-seed.db");
  const tmpWritePath = `${targetPath}.${process.pid}.tmp`;

  try {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    if (fs.existsSync(snapshotGz)) {
      const raw = zlib.gunzipSync(fs.readFileSync(snapshotGz));
      fs.writeFileSync(tmpWritePath, raw);
      fs.renameSync(tmpWritePath, targetPath);
      return true;
    }
    if (fs.existsSync(bundledDb)) {
      fs.copyFileSync(bundledDb, tmpWritePath);
      fs.renameSync(tmpWritePath, targetPath);
      return true;
    }
  } catch {
    if (fs.existsSync(tmpWritePath)) {
      try {
        fs.unlinkSync(tmpWritePath);
      } catch {
        // ignore cleanup error
      }
    }
    return fs.existsSync(targetPath);
  }

  return false;
}

function resolveDatabaseUrl(): string | undefined {
  const configured = (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    ""
  ).trim();

  if (isPostgresDatabase()) {
    return configured;
  }

  // Vercel Serverless ortamında sıkıştırılmış katalog anlık görüntüsünü /tmp altına atomik olarak aç
  if (process.env.VERCEL) {
    const tmpDb = "/tmp/sinekesif.db";
    hydrateSqliteFromSnapshot(tmpDb);
    return `file:${tmpDb}`;
  }

  // Yerel kurulum veya Railway/Render container ortamında dev.db yoksa anlık görüntüden otomatik oluştur
  if (!configured || configured === "file:./dev.db") {
    const localDb = path.join(process.cwd(), "prisma", "dev.db");
    if (!fs.existsSync(localDb)) {
      hydrateSqliteFromSnapshot(localDb);
    }
    return configured || "file:./dev.db";
  }

  return configured;
}

function createPrismaClient() {
  const url = resolveDatabaseUrl();
  return new PrismaClient({
    ...(url ? { datasources: { db: { url } } } : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
