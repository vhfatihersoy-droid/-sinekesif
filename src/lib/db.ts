import fs from "node:fs";
import path from "node:path";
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

function resolveDatabaseUrl(): string | undefined {
  const configured = (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    ""
  ).trim();

  if (isPostgresDatabase()) {
    return configured;
  }

  // Vercel Serverless ortamında salt-okunur dosya sisteminden /tmp altına yazılabilir kopya aç
  if (process.env.VERCEL) {
    const tmpDb = "/tmp/sinekesif.db";
    if (!fs.existsSync(tmpDb)) {
      const bundledDb = path.join(process.cwd(), "prisma", "vercel-seed.db");
      if (fs.existsSync(bundledDb)) {
        fs.copyFileSync(bundledDb, tmpDb);
      }
    }
    return `file:${tmpDb}`;
  }

  return configured || "file:./dev.db";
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
