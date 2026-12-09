import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const root = process.cwd();
const schemaPath = path.join(root, "prisma", "schema.prisma");
const dbUrl = (process.env.DATABASE_URL || process.env.POSTGRES_PRISMA_URL || "").trim();
const isPostgres = dbUrl.startsWith("postgres://") || dbUrl.startsWith("postgresql://");

function run(cmd) {
  console.log(`[vercel-build] Running: ${cmd}`);
  execSync(cmd, { stdio: "inherit", env: process.env });
}

if (isPostgres) {
  console.log("[vercel-build] PostgreSQL algılandı — Prisma şeması PostgreSQL için yapılandırılıyor...");
  const schema = fs.readFileSync(schemaPath, "utf8");
  const updated = schema.replace('provider = "sqlite"', 'provider = "postgresql"');
  fs.writeFileSync(schemaPath, updated, "utf8");

  if (!process.env.DATABASE_URL && process.env.POSTGRES_PRISMA_URL) {
    process.env.DATABASE_URL = process.env.POSTGRES_PRISMA_URL;
  }

  run("npx prisma generate");
  run("npx prisma db push --skip-generate");
  run("npx tsx prisma/seed.ts");
  run("npx next build");
} else {
  console.log(
    "[vercel-build] Harici PostgreSQL DATABASE_URL tanımlı değil — yerleşik ön-tohumlu SQLite anlık görüntüsü ile derleniyor..."
  );
  const seedDbPath = path.join(root, "prisma", "vercel-seed.db");
  process.env.DATABASE_URL = `file:${seedDbPath}`;

  if (fs.existsSync(seedDbPath)) {
    fs.unlinkSync(seedDbPath);
  }

  run("npx prisma generate");
  run("npx prisma db push --skip-generate");
  run("npx tsx prisma/seed.ts");
  run("npx next build");
}
