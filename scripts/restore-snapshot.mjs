import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const root = process.cwd();
const snapshotGz = path.join(root, "prisma", "catalog-snapshot.db.gz");
const targetDb = path.join(root, "prisma", "dev.db");

if (!fs.existsSync(snapshotGz)) {
  console.error("Hata: prisma/catalog-snapshot.db.gz bulunamadı.");
  process.exit(1);
}

const raw = zlib.gunzipSync(fs.readFileSync(snapshotGz));
fs.writeFileSync(targetDb, raw);
console.log(
  `Tamamlandı: prisma/dev.db (${(raw.length / 1024 / 1024).toFixed(2)} MB) katalog anlık görüntüsünden geri yüklendi.`
);
