# SECURITY AUDIT — CIVICTRACE

**Tanggal Audit:** 17 Desember 2026  
**Ruang Lingkup:** Frontend (`src/`), Backend Express (`server/`), API endpoints, autentikasi, otorisasi (RBAC), sesi, CSRF/CORS, headers keamanan, validasi input, dependency supply-chain, secret scanning, dan konfigurasi environment.

---

## Ringkasan Eksekutif

- **Total temuan:** 9 (0 Critical, 5 High, 3 Medium, 1 Low)
- **Telah diperbaiki & diverifikasi:** 8 temuan (seluruh High & Medium)
- **Tersisa (non-blocking / lokal dev):** 1 temuan Low (file lokal SQLite sisa prototipe lama yang sudah terblokir `.gitignore`)
- **Hasil `npm audit --omit=dev`:** `0 vulnerabilities`
- **Hasil Secret Scan (112 file terlacak Git):** `0 real secrets` ditemukan
- **Status Kesiapan Keamanan:** **SIAP PRODUCTION DEPLOY** (fitur draft Brevo OTP sudah dicabut sesuai keputusan user; autentikasi email/password + sesi cookie HttpOnly + CSRF tetap aktif penuh)

---

## Daftar Temuan & Status Perbaikan

### High Risk

| ID | Temuan | Lokasi | Risiko Sebelum | Perbaikan | Risiko Sesudah |
| --- | --- | --- | --- | --- | --- |
| **SEC-01** | **Paparan PII (email pelapor & UUID internal) pada endpoint publik** `GET /api/infrastructures` dan `GET /api/infrastructures/:id` | `server/routes/infrastructureRoutes.js` | Pengunjung anonim maupun warga lain dapat membaca `reporterId` (alamat email warga pelapor) dan `ownerUserId` langsung dari respons JSON publik. | Ditambahkan middleware `optionalAuth` (`server/middleware/authenticate.js`) dan fungsi `sanitizeInfrastructureForViewer` (`server/validators/infrastructureValidators.js`). Email & UUID pelapor disembunyikan dari publik/pengguna lain; pemilik laporan ditandai `isOwner: true` agar *Status Laporan Saya* tetap akurat, sedangkan `admin` tetap mendapat visibilitas operasional penuh. | **Low** (Teruji di `security-validators.test.js`) |
| **SEC-02** | **Kurangnya proteksi CSRF pada mutasi `/api/reports` & tidak adanya rate limit pada `/api/reviews/:id/like`** | `server/routes/reportRoutes.js`, `server/routes/reviewRoutes.js` | Endpoint `POST/PATCH/DELETE /api/reports` rentan terhadap serangan CSRF lintas situs; endpoint like ulasan dapat di-spam tanpa batas. | Ditambahkan `requireCsrf` pada seluruh mutasi `/api/reports` (`POST`, `PATCH`, `DELETE`) dan ditambahkan `reviewLikeLimiter` (60 req / 15 menit per IP) di `server/middleware/rateLimit.js` & `server/routes/reviewRoutes.js`. | **Low** (Diverifikasi lewat `rbac.test.js`) |
| **SEC-03** | **Validasi URL foto & input payload infrastruktur belum ketat** | `server/routes/infrastructureRoutes.js` | Field `photoUrl`, `beforePhotoUrl`, `afterPhotoUrl`, `thumbnailUrl`, koordinat `lat`/`lng`, status, dan panjang teks tidak divalidasi skemanya (berpotensi menyimpan skema berbahaya seperti `javascript:` atau `data:text/html` serta payload besar tak terkontrol). | Dibuat `server/validators/infrastructureValidators.js` yang memvalidasi skema gambar aman (`https:`, `http:`, `/images/...`, atau `data:image/(jpeg|jpg|png|webp|gif);base64,...` maks ~5MB), batas panjang teks, enum kondisi/status, dan rentang koordinat `lat`/`lng`. | **Low** (Teruji di `security-validators.test.js`) |
| **SEC-04** | **Batas body JSON `10mb` diterapkan global ke seluruh endpoint** | `server/app.js` | Endpoint ringan seperti `/api/auth/login` atau `/api/reviews` menerima payload hingga 10 MB, meningkatkan risiko konsumsi memori / DoS. | `express.json({ limit: '10mb' })` dibatasi **hanya** untuk `/api/infrastructures` (upload foto bukti), sedangkan seluruh endpoint lainnya dikunci di batas ketat `64kb`. | **Low** |
| **SEC-05** | **Potensi kebocoran kredensial `DATABASE_URL` pada log CLI/server** | `server/scripts/migrate.js`, `server/scripts/seed-admin.js`, `server/index.js` | String koneksi PostgreSQL (yang memuat username & password) dicetak langsung ke `stdout` saat migrasi/seed/boot development. | Ditambahkan fungsi `redactDatabaseUrl()` di `server/config/env.js` untuk menyamarkan kredensial (`postgresql://***:***@host:port/db`) sebelum dicatat ke log mana pun. | **Low** (Teruji di `security-validators.test.js`) |

### Medium Risk

| ID | Temuan | Lokasi | Risiko Sebelum | Perbaikan | Risiko Sesudah |
| --- | --- | --- | --- | --- | --- |
| **SEC-06** | **Penggantian password tidak mencabut sesi perangkat lain** | `server/controllers/authController.js`, `server/models/sessionModel.js` | Jika akun sempat diakses di perangkat lain, sesi lama tetap aktif setelah pengguna mengganti password lewat `POST /api/auth/change-password`. | Ditambahkan `revokeOtherUserSessions(userId, currentSessionId)` di `sessionModel.js` dan dipanggil otomatis saat `changePassword` berhasil. | **Low** |
| **SEC-07** | **Header `Content-Security-Policy` nonaktif di Helmet** | `server/app.js` | `helmet({ contentSecurityPolicy: false })` menonaktifkan perlindungan CSP dan `frame-ancestors` terhadap XSS/clickjacking. | Diaktifkan CSP yang kompatibel dengan Vite SPA, Leaflet, tile peta Esri/Google, Google Fonts, dan gambar `data:`/`blob:`, dengan `objectSrc: ["'none'"]` dan `frameAncestors: ["'none'"]`, serta `referrerPolicy: strict-origin-when-cross-origin`. | **Low** |
| **SEC-08** | **Koneksi SSE `/api/infrastructures/stream` tidak dibatasi per IP** | `server/routes/infrastructureRoutes.js` | Klien dapat membuka koneksi EventSource tak terbatas dan menghabiskan file descriptor server. | Ditambahkan pembatasan maksimum 10 koneksi SSE aktif per IP (mengembalikan `429 Too Many Requests` jika terlampaui) dengan pembersihan otomatis pada event `close`. | **Low** |

### Low Risk (Operasional / Lokal Dev)

| ID | Temuan | Lokasi | Status & Rekomendasi |
| --- | --- | --- | --- |
| **SEC-09** | File SQLite lama masih tersisa secara lokal di folder kerja (`server/data/civictrace.sqlite*`) | `server/data/` | Sudah terblokir `.gitignore` dan **tidak pernah masuk ke Git/produksi**; aman dihapus secara lokal agar tidak membingungkan. |

---

## Pemeriksaan Dependency & Secret Scanning

- **Penghapusan Paket Tidak Terpakai:** `google-auth-library` dan `recharts` dihapus dari `package.json` & `package-lock.json` (-58 paket dari `node_modules`).
- **Status `npm outdated` Saat Ini:** Tersisa 5 paket dengan versi mayor lebih baru (`express 4.22.3 -> 5.3.0`, `vite 6.4.6 -> 8.4.4`, `@vitejs/plugin-react 4.7.0 -> 6.3.1`, `framer-motion 12.43.0 -> 15.0.3`, `lucide-react 0.475.0 -> 1.93.0`). Seluruhnya sudah berada di patch/minor terbaru untuk versi mayor masing-masing (`Current === Wanted`) dan lolos `npm audit --omit=dev` dengan **0 vulnerabilities**. Upgrade versi mayor sengaja ditahan agar tidak memicu breaking changes menjelang deployment.
- **Secret Scan (112 file terlacak Git):** Pemindaian seluruh berkas terhadap pola API key, private key, JWT, token, dan kredensial DB menghasilkan **0 secret nyata**. `.env.example` juga dibersihkan dari variabel yang sudah tidak dipakai (`VITE_GOOGLE_CLIENT_ID`).

---

## Verifikasi Kontrol Keamanan Inti

- **SQL Injection:** Seluruh query PostgreSQL pada semua model (`userModel`, `sessionModel`, `infraModel`, `reportModel`, `reviewModel`, `passwordResetModel`) memakai parameterized query (`$1`, `$2`, ...). Tidak ditemukan interpolasi input user ke string SQL.
- **Password Hashing:** Menggunakan **Argon2id** (`@node-rs/argon2`, `memoryCost: 19456`, `timeCost: 2`) dengan dummy hash check (`burnPasswordCheck`) untuk mencegah user enumeration berbasis waktu.
- **Session & Cookie:** Token sesi 256-bit acak di-hash SHA-256 di database; cookie menggunakan `HttpOnly`, `Secure` (production), `SameSite=Lax`. Tidak ada token sesi yang disimpan di `localStorage`.
- **RBAC Server-Side:** `requireRole('admin')` membaca ulang role pengguna langsung dari database pada setiap request sensitif. User biasa tidak dapat mengakses `/api/admin/*`, membuat/mengubah/menghapus data infrastruktur admin, maupun menaikkan role sendiri saat registrasi.
- **Frontend XSS:** Tidak ditemukan `dangerouslySetInnerHTML`, `innerHTML`, `eval`, atau `document.write` pada seluruh kode React. `L.divIcon` hanya merender SVG statis dengan warna tervalidasi.
- **Secrets Hygiene:** `.gitignore` memblokir `.env`, `server/.env`, `*.sqlite*`, `*.key`, `*.pem`. Tidak ada secret atau kredensial yang tersimpan di repository.
