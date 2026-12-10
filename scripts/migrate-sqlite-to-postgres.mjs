#!/usr/bin/env node
/**
 * SineKeşif SQLite -> PostgreSQL (Neon / Supabase / Railway) Tek Komutluk Göç Scripti
 *
 * Kullanım:
 *   POSTGRES_URL="postgresql://user:pass@host/db?sslmode=require" npm run db:migrate-pg
 *
 * Not: Yerel sqlite3 ve psql CLI'ları yerine saf SQLite JSON dışa aktarımı + Prisma Client ile çalışır;
 * tüm 25.234 film, 24 üye, 52.298 Türkçe yorum, listeler ve ayarları güvenli biçimde (skipDuplicates) aktarır.
 */

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { execSync } from "node:child_process";

const root = process.cwd();
const targetUrl = (process.env.POSTGRES_URL || process.env.TARGET_DATABASE_URL || "").trim();

if (!targetUrl.startsWith("postgres://") && !targetUrl.startsWith("postgresql://")) {
  console.error(
    "Hata: Hedef PostgreSQL bağlantı adresi gerekli.\nÖrnek:\n  POSTGRES_URL=\"postgresql://...\" npm run db:migrate-pg"
  );
  process.exit(1);
}

const sourceDb = path.join(root, "prisma", "dev.db");
const snapshotGz = path.join(root, "prisma", "catalog-snapshot.db.gz");

if (!fs.existsSync(sourceDb)) {
  if (!fs.existsSync(snapshotGz)) {
    console.error("Hata: Ne prisma/dev.db ne de prisma/catalog-snapshot.db.gz bulundu.");
    process.exit(1);
  }
  console.log("[migrate-pg] catalog-snapshot.db.gz -> prisma/dev.db açılıyor...");
  fs.writeFileSync(sourceDb, zlib.gunzipSync(fs.readFileSync(snapshotGz)));
}

const dumpDir = path.join(root, "prisma", ".pg-dump-tmp");
fs.mkdirSync(dumpDir, { recursive: true });

const tables = [
  "User",
  "MovieCache",
  "Comment",
  "CommentVote",
  "CommentReport",
  "UserMovieList",
  "CustomList",
  "CustomListItem",
  "AppSetting",
];

console.log("[migrate-pg] 1/4 Yerel SQLite verisi JSON olarak dışa aktarılıyor...");
for (const table of tables) {
  const outFile = path.join(dumpDir, `${table}.json`);
  const json = execSync(`sqlite3 -json "${sourceDb}" "SELECT * FROM \\"${table}\\";"`, {
    maxBuffer: 1024 * 1024 * 256,
    encoding: "utf8",
  });
  fs.writeFileSync(outFile, json.trim() || "[]", "utf8");
}

const schemaPath = path.join(root, "prisma", "schema.prisma");
const originalSchema = fs.readFileSync(schemaPath, "utf8");

try {
  console.log("[migrate-pg] 2/4 Prisma şeması hedef PostgreSQL için hazırlanıyor...");
  fs.writeFileSync(
    schemaPath,
    originalSchema.replace('provider = "sqlite"', 'provider = "postgresql"'),
    "utf8"
  );

  const pgEnv = { ...process.env, DATABASE_URL: targetUrl };
  execSync("npx prisma generate", { stdio: "inherit", env: pgEnv });
  execSync("npx prisma db push --skip-generate", { stdio: "inherit", env: pgEnv });

  console.log("[migrate-pg] 3/4 Veriler toplu (batch) olarak PostgreSQL'e yazılıyor...");
  const { PrismaClient } = await import("@prisma/client");
  const pg = new PrismaClient({ datasources: { db: { url: targetUrl } } });

  const toDate = (v) => (v ? new Date(typeof v === "number" ? v : v) : new Date());
  const toBool = (v) => Boolean(v && v !== 0 && v !== "0");

  async function batchInsert(label, rows, fn, batchSize = 500) {
    if (rows.length === 0) {
      console.log(`  - ${label}: 0 kayıt (atlandı)`);
      return;
    }
    let done = 0;
    for (let i = 0; i < rows.length; i += batchSize) {
      const chunk = rows.slice(i, i + batchSize);
      await fn(chunk);
      done += chunk.length;
      if (done % 5000 === 0 || done === rows.length) {
        console.log(`  - ${label}: ${done}/${rows.length}`);
      }
    }
  }

  const readRows = (t) => JSON.parse(fs.readFileSync(path.join(dumpDir, `${t}.json`), "utf8"));

  await batchInsert("User", readRows("User"), (chunk) =>
    pg.user.createMany({
      data: chunk.map((r) => ({ ...r, createdAt: toDate(r.createdAt) })),
      skipDuplicates: true,
    })
  );

  await batchInsert("MovieCache", readRows("MovieCache"), (chunk) =>
    pg.movieCache.createMany({
      data: chunk.map((r) => ({
        ...r,
        cachedAt: toDate(r.cachedAt),
        expiresAt: toDate(r.expiresAt),
      })),
      skipDuplicates: true,
    })
  );

  const allComments = readRows("Comment");
  const rootComments = allComments.filter((c) => !c.parentId);
  const replyComments = allComments.filter((c) => Boolean(c.parentId));

  const mapComment = (r) => ({
    ...r,
    isSpoiler: toBool(r.isSpoiler),
    isHidden: toBool(r.isHidden),
    createdAt: toDate(r.createdAt),
    updatedAt: toDate(r.updatedAt),
  });

  await batchInsert("Comment (kök)", rootComments, (chunk) =>
    pg.comment.createMany({ data: chunk.map(mapComment), skipDuplicates: true })
  );
  await batchInsert("Comment (yanıt)", replyComments, (chunk) =>
    pg.comment.createMany({ data: chunk.map(mapComment), skipDuplicates: true })
  );

  await batchInsert("CommentVote", readRows("CommentVote"), (chunk) =>
    pg.commentVote.createMany({
      data: chunk.map((r) => ({ ...r, createdAt: toDate(r.createdAt) })),
      skipDuplicates: true,
    })
  );

  await batchInsert("CommentReport", readRows("CommentReport"), (chunk) =>
    pg.commentReport.createMany({
      data: chunk.map((r) => ({ ...r, createdAt: toDate(r.createdAt) })),
      skipDuplicates: true,
    })
  );

  await batchInsert("UserMovieList", readRows("UserMovieList"), (chunk) =>
    pg.userMovieList.createMany({
      data: chunk.map((r) => ({ ...r, createdAt: toDate(r.createdAt) })),
      skipDuplicates: true,
    })
  );

  await batchInsert("CustomList", readRows("CustomList"), (chunk) =>
    pg.customList.createMany({
      data: chunk.map((r) => ({
        ...r,
        isPublic: toBool(r.isPublic),
        createdAt: toDate(r.createdAt),
        updatedAt: toDate(r.updatedAt),
      })),
      skipDuplicates: true,
    })
  );

  await batchInsert("CustomListItem", readRows("CustomListItem"), (chunk) =>
    pg.customListItem.createMany({
      data: chunk.map((r) => ({ ...r, createdAt: toDate(r.createdAt) })),
      skipDuplicates: true,
    })
  );

  await batchInsert("AppSetting", readRows("AppSetting"), (chunk) =>
    pg.appSetting.createMany({
      data: chunk.map((r) => ({ ...r, updatedAt: toDate(r.updatedAt) })),
      skipDuplicates: true,
    })
  );

  await pg.$disconnect();
  console.log("[migrate-pg] Göç başarıyla tamamlandı!");
} finally {
  console.log("[migrate-pg] 4/4 Yerel SQLite şeması geri yükleniyor...");
  fs.writeFileSync(schemaPath, originalSchema, "utf8");
  fs.rmSync(dumpDir, { recursive: true, force: true });
  execSync("npx prisma generate", { stdio: "inherit" });
}
