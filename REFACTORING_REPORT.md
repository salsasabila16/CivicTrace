# REFACTORING & VALIDATION REPORT — CIVICTRACE

**Tanggal:** 17 Desember 2026  
**Prinsip yang Diterapkan:** SOLID, DRY, KISS, Separation of Concerns, Defense-in-Depth, Natural Readable Code, Zero UI/Feature Regression.

---

## Ringkasan File yang Dibuat & Diperbaiki

### 1. Keamanan & Validasi Backend
- `server/validators/infrastructureValidators.js` *(baru)* — Validasi terpusat URL foto aman (anti-XSS `javascript:`/`data:text/html`/`svg`), batas panjang teks, validasi koordinat `lat`/`lng`, validasi enum status/kondisi, serta sanitasi PII (`sanitizeInfrastructureForViewer`) agar email pelapor tidak terekspos ke publik.
- `server/middleware/authenticate.js` — Penambahan `optionalAuth` untuk endpoint baca publik dengan deteksi kepemilikan aman.
- `server/middleware/rateLimit.js` — Penambahan `reviewLikeLimiter` (60 req / 15 menit per IP).
- `server/routes/infrastructureRoutes.js` — Penerapan `optionalAuth`, sanitasi PII, validasi payload ketat pada seluruh write endpoint, dan batas maks 10 koneksi SSE per IP.
- `server/routes/reportRoutes.js` — Penambahan `requireCsrf` pada seluruh mutasi (`POST`, `PATCH`, `DELETE`).
- `server/routes/reviewRoutes.js` — Penerapan `reviewLikeLimiter` pada `POST /:id/like`.
- `server/app.js` — Pengaktifan Helmet CSP & `Referrer-Policy` yang kompatibel dengan Leaflet/Fonts, serta pemisahan limit JSON `10mb` khusus `/api/infrastructures` dan `64kb` untuk semua endpoint lain.
- `server/models/sessionModel.js` & `server/controllers/authController.js` — Penambahan `revokeOtherUserSessions()` saat penggantian password.
- `server/config/env.js`, `server/index.js`, `server/scripts/migrate.js`, `server/scripts/seed-admin.js` — Penyamaran kredensial database via `redactDatabaseUrl()`, pembersihan sesi kedaluwarsa tiap 1 jam (`.unref()`), dan graceful DB close saat shutdown.

### 2. Integritas & Performa Database
- `server/db/index.js` — Penambahan helper `withTransaction(fn)`.
- `server/models/passwordResetModel.js` — Pembungkusan operasi tulis multi-query dalam transaksi SQL atomik.
- `server/db/migrations/005_security_and_indexes.sql` *(baru)* — Penambahan 3 indeks performa non-destruktif (`idx_infrastructures_created_at`, `idx_sessions_user_active`, `idx_reviews_user_id`).
- `server/scripts/seed-infrastructures.js` — Perbaikan penutupan `pg.Pool` pada blok `finally`.

### 3. Clean Code, Modularisasi, & Natural Readability Frontend
- `src/utils/formatters.js` *(baru)* — Modul tunggal untuk `formatDateId`, `formatMonthLabel`, `getTodayIso`, `getInitials`, dan `formatTrackingCode`.
- `src/utils/civicMetrics.js` *(baru)* — Ekstraksi kalkulasi metrik dashboard murni dari `CivicContext.jsx` dengan default parameter defensif.
- `src/context/CivicContext.jsx` — Menggunakan `formatters.js`, `civicMetrics.js`, serta mendukung penanda kepemilikan `inc.isOwner` tanpa ketergantungan pada email PII publik.
- `src/components/dashboard/*`, `src/components/admin/*`, `src/components/landing/*`, `src/components/auth/*`, `src/App.jsx`, `src/components/CivicLogo.jsx`, `src/components/BanjarArchSilhouette.jsx`, `src/components/BeforeAfterSlider.jsx`, `src/components/BanjarTileMap.jsx` — Penghapusan duplikasi fungsi helper, penambahan fallback `default` warna pin peta, serta pembersihan 193 baris komentar dekoratif/narasi AI agar kode mudah dibaca secara natural.
- `server/scripts/dev-all.js` & `.env.example` — Penghapusan variabel mati `npx` dan konfigurasi usang.
- `package.json` & `package-lock.json` — Penghapusan 2 dependency tidak terpakai (`google-auth-library`, `recharts`; -58 paket dari `node_modules`).

### 4. Test Suite
- `server/tests/security-validators.test.js` *(baru)* — 5 unit test keamanan (redaksi URL DB, anti-XSS foto, validasi koordinat/enum, sanitasi PII publik vs pemilik vs admin).
- `server/tests/infra.test.js` & `server/tests/rbac.test.js` — Perbaikan hardcoded DB user `mac` -> `postgres` serta penambahan verifikasi CSRF pada `/api/reports`.

---

## Hasil Pengujian Nyata (Terverifikasi)

| Pemeriksaan | Perintah | Hasil |
| --- | --- | --- |
| Syntax Check seluruh backend | `node --check server/**/*.js` | **PASS** (0 error) |
| Server Integration & Security Tests (PostgreSQL) | `npm run test:server` | **30 / 30 PASS** (`auth.test.js` 16, `infra.test.js` 3, `rbac.test.js` 6, `security-validators.test.js` 5; durasi 2.12s) |
| Unit Test Frontend Utilities | `node` assert pada `formatters.js` & `civicMetrics.js` | **PASS** |
| Production Frontend Build | `npm run build` | **PASS** (`✓ built in 4.06s`, 2045 modul, 0 error) |
| Dependency Vulnerability Scan | `npm audit --omit=dev` | **PASS** (`found 0 vulnerabilities`) |
| Secret Scan (112 file terlacak Git) | Pemindaian pola API key / token / DB URL | **PASS** (`0 real secrets`) |
| Lint | — | Tidak tersedia script `lint` di `package.json` |

---

## Kesiapan Deployment

- **Seluruh temuan keamanan High & Medium sudah ditutup dan diverifikasi lewat 30/30 pengujian otomatis serta build produksi.**
- Fitur draft Brevo OTP sudah dihapus bersih sesuai arahan sehingga tidak ada ketergantungan environment eksternal baru yang menghambat deployment.
- **Kesimpulan:** CivicTrace **SIAP DEPLOY** ke GitHub, Railway (backend + migrasi `005_security_and_indexes.sql`), dan Vercel (frontend).
