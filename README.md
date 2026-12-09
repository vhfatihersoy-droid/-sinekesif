# SineKeşif — Film Tavsiyesi ve Keşif Platformu

Modern, SEO uyumlu, koyu temalı ve topluluk odaklı film keşif platformu.

## Özellikler
- **Resmi IMDb Veri Seti & Otomatik Günlük Güncelleme (`datasets.imdbws.com`):**
  - IMDb'nin her gün güncellediği resmi `title.basics.tsv.gz` ve `title.ratings.tsv.gz` veri setlerinden son 10 yılın (**2016–2026**) tüm nitelikli filmlerini (binlerce film, gerçek IMDb puanı ve oy sayısı) akış halinde çeker.
  - **Otomatik Güncelleme Kurgusu:** Dahili Next.js arka plan zamanlayıcısı (`src/instrumentation.ts`) her 24 saatte bir otomatik eşitleme yapar; ayrıca `POST /api/cron/imdb-sync` (`CRON_SECRET` korumalı webhook), `npm run db:sync-imdb` CLI komutu ve `/admin` panelinden tek tıkla manuel tetikleme desteklenir.
- **Zengin Film Kataloğu:** Küratörlü Türkçe klasik & modern filmler + IMDb resmi 2016–2026 arşivi.
- **İki Filmi Karşılaştır (`/karsilastir`):** IMDb puanı, oy sayısı, Metacritic, süre, ortak türler ve fragmanlarıyla yan yana film düellosu.
- **SineQuiz (`/quiz`):** IMDb Alt/Üst seri düellosu, yönetmen tahmini ve vizyon yılı sinema bilgi yarışması.
- **Hızlı Komut Paleti (`⌘K` / `Ctrl+K`):** Her sayfadan anında 16.984 filmde arama, sayfalara atlama ve *"Rastgele IMDb 8.0+ Film Aç"* özelliği.
- **Editör Seçkileri & Koleksiyonlar (`/koleksiyonlar`):** 8 tematik küratör koleksiyonu (*Zihin Yakan Ters Köşeler, 2024–2026'nın En Çok Konuşulanları, Türk Sineması Ödüllü Seçkisi, Oscar & Cannes Zaferleri* vb.).
- **Sinema Rehberi & Analizler (`/rehber`):** Yönetmen dosyaları ve tür inceleme makaleleri (içeride geçen filmlerle doğrudan bağlantılı).
- **Günün Film Önerisi & Topluluk Akışı:** Ana sayfada her gün yenilenen günün filmi kartı ve en çok beğenilen topluluk incelemeleri.
- **Sinematik Ana Sayfa:** 5 slaytlık otomatik dönen Hero Carousel, **IMDb Top 10** yatay sinema şeridi ve tek tıkla **Hızlı Keşif** kısayolları.
- **Gelişmiş Keşif, Filtreleme ve Sıralama:** IMDb puanı, topluluk puanı, popülerlik, en çok yorumlananlar, vizyon yılı ve süreye göre 9 sıralama seçeneği; çoklu tür, minimum IMDb, yıl aralığı, süre ve dijital platform (`Netflix`, `Prime Video`, `Disney+`, `MUBI`, `BluTV`, `Apple TV+`) filtreleri — URL query parametreleriyle paylaşılabilir.
- **Fragman Deneyimi:** Film kartlarından tek tıkla açılan çoklu YouTube fragman modalı ve detay sayfasında gecikmesiz gömülü oynatıcı.
- **Topluluk & Yorum Sistemi:** 1–10 puanlama, **Spoiler gizleme/blur koruması**, iç içe yanıtlar, faydalı bulma (upvote), uygunsuz yorum bildirme ve yorum sıralama.
- **Akıllı Tavsiye Araçları:**
  - **"Bugün Ne İzlesem?" (`/ne-izlesem`):** 4 soruluk interaktif öneri sihirbazı.
  - **SineAsistan (Yüzen Sohbet Çekmecesi):** Doğal Türkçe cümlelerle film öneren akıllı sohbet asistanı.
- **Kişisel Listeler & Paylaşılabilir Profil (`/listelerim`, `/profil/[username]`):** İzleme Listem, İzlediklerim, Favorilerim ve tek tıkla paylaşılabilir profil bağlantısı.
- **Admin Moderasyon & Canlı TMDB/OMDb API Merkezi (`/admin`):**
  - Sunucu tarafında güvenle saklanan TMDB ve OMDb API anahtarlarını panelden ekleyip test etme.
  - Tek tıkla TMDB Popüler / En Yüksek Puanlı / Vizyondakiler içe aktarma ve OMDb üzerinden gerçek IMDb/Metacritic puanı güncelleme.
  - Bildirilen yorumları gizleme, geri alma veya kapatma moderasyon kuyruğu.

## Kurulum ve Çalıştırma

```bash
cp .env.example .env
npm install
npm run db:setup
npm run dev
```

Uygulama `http://localhost:3000` adresinde açılır.

### Demo Yönetici Hesabı
- **E-posta:** `sinefil@sinekesif.com`
- **Şifre:** `demo1234`
- **Rol:** `ADMIN` (`/admin` paneline erişebilir)

## Vercel ile Kalıcı Canlı Yayın
1. [Vercel Import](https://vercel.com/new/import?s=https://github.com/vhfatihersoy-droid/-sinekesif) üzerinden projeyi içe aktarın ve **Deploy**'a tıklayın.
2. İlk kurulumda veritabanı bağlamasanız bile site yerleşik 90 filmlik vitrinle anında açılır.
3. Kalıcı kullanıcı/yorum kayıtları ve 16.000+ IMDb senkronizasyonu için Vercel **Storage → Neon Postgres** eklemeniz yeterlidir (`scripts/vercel-build.mjs` PostgreSQL'i otomatik algılar ve şemayı kurar).
