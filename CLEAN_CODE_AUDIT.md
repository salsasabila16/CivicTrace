# CLEAN CODE AUDIT — CIVICTRACE

**Tanggal Audit:** 17 Desember 2026  
**Ruang Lingkup:** Seluruh codebase frontend (`src/`), backend (`server/`), konfigurasi build (`package.json`, `vite.config.js`), keterbacaan/kebersihan komentar (*natural code hygiene*), dan test suite (`server/tests/`).

---

## Ringkasan Temuan

| ID | Risiko | Kategori | Lokasi | Status |
| --- | --- | --- | --- | --- |
| **CC-01** | **High** | Unused Dependencies | `package.json` & `package-lock.json` (`google-auth-library`, `recharts`) | **Diperbaiki** (-58 paket) |
| **CC-02** | **Medium** | Duplikasi Kode (DRY) | `formatDateId` (5 file), `getInitials` (2 file), `CATEGORIES` (3 file), `getTodayIso` (2 file) | **Diperbaiki** |
| **CC-03** | **Medium** | God Context / Separation of Concerns | `src/context/CivicContext.jsx` (perhitungan metrik tercampur dengan state & API) | **Diperbaiki** (ekstraksi `src/utils/civicMetrics.js`) |
| **CC-04** | **Medium** | Hardcoded Local DB User di Test | `server/tests/infra.test.js`, `server/tests/rbac.test.js` (`postgresql://mac@...`) | **Diperbaiki** |
| **CC-05** | **Medium** | Komentar Gaya AI / Noise Berlebihan | 283 baris komentar dekoratif (`===`, header ALL-CAPS, narasi elemen JSX yang sudah jelas) di `src/` & `server/` | **Diperbaiki** (diringkas menjadi 90 komentar *"why"* yang bernilai) |
| **CC-06** | **Low** | Dead Code & Edge-Case Fallback | `server/scripts/dev-all.js` (variabel `npx` tak terpakai), `src/components/BanjarTileMap.jsx` (switch tanpa `default`), `.env.example` (`VITE_GOOGLE_CLIENT_ID` usang) | **Diperbaiki** |
| **CC-07** | **Low** | Ukuran Komponen Besar | `InfrastructureDetailView.jsx` (~832 baris), `CitizenReportFormView.jsx` (~805 baris), `LoginPage.jsx` (~777 baris), `AdminInfrastructureView.jsx` (~775 baris) | **Tercatat (refactoring bertahap pasca-rilis)** |
| **CC-08** | **Low** | Bundle Chunk > 500 KB | Vite warning `dist/assets/index-*.js` (~924 KB minified / 257 KB gzip) | **Tercatat (kandidat `React.lazy` untuk panel Admin & Leaflet)** |

---

## Detail Temuan & Refactoring yang Dilakukan

### 1. Penghapusan Dependency Tidak Terpakai (`CC-01`)
- Hasil pemindaian impor menunjukkan **`google-auth-library`** (0 impor) dan **`recharts`** (0 impor) tidak pernah digunakan di `src/` maupun `server/`.
- Keduanya dihapus dari `package.json` dan disinkronkan ke `package-lock.json` (`npm install` memangkas 58 paket dari `node_modules`).

### 2. Penghapusan Duplikasi Helper (`CC-02`)
- Sebelumnya fungsi `formatDateId` & objek `MONTH_ID` disalin-tempel pada 5 file berbeda (`CitizenMyReportsView.jsx`, `CitizenProofView.jsx`, `InfrastructureDetailView.jsx`, `landingUtils.js`, `reportUi.jsx`), `getInitials` di 2 file (`DashboardLayout.jsx`, `LaporanUlasanView.jsx`), dan daftar kategori di 3 file.
- Dibuat modul tunggal [src/utils/formatters.js](src/utils/formatters.js) (`formatDateId`, `formatMonthLabel`, `getTodayIso`, `getInitials`, `formatTrackingCode`) serta penggunaan terpusat `DEFAULT_CATEGORIES` dan `BANJAR_DISTRICTS` dari [src/data/seedData.js](src/data/seedData.js).

### 3. Pemisahan Kalkulasi Metrik dari Context (`CC-03`)
- Perhitungan agregasi statistik (~110 baris) dipindahkan dari [src/context/CivicContext.jsx](src/context/CivicContext.jsx) ke fungsi murni `computeCivicMetrics(items = [], categories = DEFAULT_CATEGORIES)` di [src/utils/civicMetrics.js](src/utils/civicMetrics.js).
- Context menjadi lebih fokus pada manajemen state dan sinkronisasi API, sementara metrik dapat diuji secara unit tanpa React DOM.

### 4. Natural Code & Comment Hygiene (`CC-05`)
- Menghapus **193 baris komentar gaya AI** di seluruh frontend dan backend: banner pemisah `{/* ==== ... ==== */}`, label ALL-CAPS (`{/* FOOTER CONTENT */}`, `{/* BRAND */}`), JSDoc bertele-tele, serta komentar JSX yang hanya mengulang struktur tag (`{/* Header */}`, `{/* Card Body */}`, `{/* Clean Card Footer */}`).
- Menyisakan **90 komentar pendek yang benar-benar menjelaskan alasan ("why")**, seperti aturan keamanan PII/RBAC, kendala *Firefox/Zen WebRender* (menghindari `backdrop-blur` pada header sticky), aturan foto asli warga yang read-only, serta transaksi/pooling PostgreSQL.
- Seluruh struktur JSX dan logika kode dibiarkan bersih, natural, dan tanpa perubahan tampilan maupun perilaku aplikasi.

### 5. Perbaikan Test Portability & Dead Code (`CC-04`, `CC-06`)
- Mengganti fallback user database hardcoded `mac` pada `server/tests/infra.test.js` dan `server/tests/rbac.test.js` menjadi `postgres` agar konsisten dengan `auth.test.js` dan environment CI/Linux.
- Menghapus variabel mati `npx` di `server/scripts/dev-all.js` dan merapikan `.env.example`.
- Menambahkan branch `default: return '#64748B';` pada `getConditionPinColor()` di `src/components/BanjarTileMap.jsx` agar warna SVG pin peta tidak pernah `undefined`.

---

## Masalah yang Belum Diselesaikan (Prioritas Rendah / Non-Blocking)

1. **Pemecahan Komponen Besar (`CC-07`):** `InfrastructureDetailView.jsx`, `CitizenReportFormView.jsx`, `LoginPage.jsx`, dan `AdminInfrastructureView.jsx` masih berukuran 770–835 baris. Sengaja tidak dipecah sekaligus pada tahap ini demi mencegah regresi UI.
2. **Code Splitting Frontend (`CC-08`):** Chunk utama Vite sebesar ~257 KB gzip dapat diperkecil lagi di iterasi berikutnya dengan `React.lazy` pada modul `Admin*` dan `LoginPage`.
3. **Konfigurasi ESLint:** Proyek belum memiliki script `lint` di `package.json`; dapat ditambahkan ESLint minimal pada iterasi berikutnya.
