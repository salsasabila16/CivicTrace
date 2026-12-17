# DATABASE AUDIT — CIVICTRACE

**Tanggal Audit:** 17 Desember 2026  
**Engine Aktual di Codebase & Produksi:** **PostgreSQL 18** (`pg` Pool, dikelola di Railway dengan volume persisten 500 MB)  
**Catatan Penting:** Deskripsi awal menyebutkan SQLite, namun seluruh lapisan database di `server/db/index.js` telah bermigrasi ke PostgreSQL. File lokal `server/data/civictrace.sqlite*` merupakan sisa prototipe lama yang **tidak digunakan oleh server** dan sudah dikecualikan oleh `.gitignore`.

---

## Struktur Skema & Relasi Saat Ini

| Tabel | Migrasi | Primary Key | Foreign Key / Relasi | Constraints Utama |
| --- | --- | --- | --- | --- |
| `schema_migrations` | `server/db/index.js` | `name TEXT` | — | Mencegah eksekusi ulang migrasi yang sama |
| `users` | `001_auth.sql` | `id TEXT` (UUID) | — | `UNIQUE` case-insensitive pada `LOWER(email)` dan `LOWER(username)`, `CHECK (role IN ('user','admin'))`, `CHECK (account_status IN ('active','suspended','pending'))` |
| `sessions` | `001_auth.sql` | `id TEXT` (UUID) | `user_id -> users(id) ON DELETE CASCADE` | `token_hash TEXT UNIQUE` |
| `password_resets` | `001_auth.sql` | `id TEXT` (UUID) | `user_id -> users(id) ON DELETE CASCADE` | `token_hash TEXT UNIQUE` |
| `reports` | `002_reports.sql` | `id TEXT` (UUID) | `owner_user_id -> users(id) ON DELETE CASCADE` | `CHECK (status IN (...))` |
| `infrastructures` | `003_infrastructures.sql` | `id TEXT` | — (`incidents` tersimpan dalam `JSONB`) | Indeks `district`, `category`, `resolution_status`, `created_at DESC` |
| `reviews` | `004_reviews.sql` | `id TEXT` | `user_id -> users(id) ON DELETE SET NULL` | `CHECK (rating >= 1 AND rating <= 5)` |
| *(Indexes)* | `005_security_and_indexes.sql` | — | — | `idx_infrastructures_created_at`, `idx_sessions_user_active`, `idx_reviews_user_id` |

---

## Temuan Audit Database & Perbaikan

| ID | Risiko | Temuan | Risiko Sebelum | Perbaikan | Risiko Sesudah |
| --- | --- | --- | --- | --- | --- |
| **DB-01** | **High** | Operasi tulis multi-query (`createPasswordReset`) berjalan tanpa transaksi SQL | Race condition dapat meninggalkan dua token aktif bersamaan atau gagal parsial. | Ditambahkan helper `withTransaction(fn)` di `server/db/index.js` (`BEGIN` / `COMMIT` / `ROLLBACK` dengan release client pada `finally`) dan diterapkan pada `passwordResetModel.js`. | **Low** |
| **DB-02** | **Medium** | Indeks belum lengkap untuk query utama | `ORDER BY created_at DESC` pada `infrastructures`, query sesi aktif `(user_id, revoked_at)`, dan lookup `reviews(user_id)` melakukan sequential scan saat data tumbuh. | Ditambahkan migrasi non-destruktif `server/db/migrations/005_security_and_indexes.sql` berisi 3 `CREATE INDEX IF NOT EXISTS`. | **Low** |
| **DB-03** | **Medium** | `server/scripts/seed-infrastructures.js` tidak menutup koneksi `pg.Pool` | Proses CLI bisa menggantung (*hang*) setelah selesai seeding. | Dibungkus blok `try { ... } finally { await closeDb(); }` serta ditambahkan penutupan pool bersih pada graceful shutdown di `server/index.js`. | **Low** |
| **DB-04** | **Low** | Pembersihan sesi kedaluwarsa hanya berjalan saat boot server | Pada server yang aktif berminggu-minggu, baris kedaluwarsa menumpuk di tabel `sessions`. | Ditambahkan interval pembersihan tiap 1 jam di `server/index.js` dengan `.unref()` dan dibersihkan saat `SIGINT`/`SIGTERM`. | **Low** |
| **DB-05** | **Low** | File legacy `server/data/civictrace.sqlite*` masih berada di disk lokal | Potensi kebingungan antar-developer mengenai sumber kebenaran database. | Dikonfirmasi tidak terlacak Git (`.gitignore`). Data produksi aman di Railway PostgreSQL; file lokal dapat dihapus aman kapan saja. | **Low** |

---

## Keamanan, Integritas, & Strategi Backup

- **SQL Injection:** 100% query memakai parameterized bindings (`$1..$N`), termasuk seluruh `UPDATE` dinamis pada `userModel.js`, `infraModel.js`, dan `reportModel.js` yang hanya mengizinkan whitelist nama kolom statis.
- **Migrasi:** Dijalankan atomik per file dalam transaksi `BEGIN / COMMIT / ROLLBACK` dan dicatat di `schema_migrations`. Tidak ada perintah destruktif (`DROP`, `TRUNCATE`) pada migrasi produksi.
- **Risiko Kehilangan Data saat Deployment:**
  - Database produksi berada pada service terpisah **Postgres** di Railway dengan persistent volume (`/var/lib/postgresql/data`), sehingga redeploy aplikasi backend/frontend **tidak menghapus data**.
  - **Rekomendasi Backup:** Aktifkan snapshot volume berkala di dashboard Railway atau jalankan backup `pg_dump` terjadwal sebelum evaluasi/lomba.
- **Catatan Arsitektur Masa Depan:** Riwayat insiden pada `infrastructures.incidents` saat ini tersimpan sebagai `JSONB`. Pendekatan ini cepat dan menjaga kompatibilitas penuh saat ini, namun jika jumlah laporan melampaui puluhan ribu baris, normalisasi ke tabel relasional `incidents` terpisah direkomendasikan di fase skala besar.
