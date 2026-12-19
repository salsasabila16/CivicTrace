<div align="center">
  <h2> CivicTrace | Tim TechSquad</h2>
</div> 

<img width="1600" height="1058" alt="mockup" src="https://github.com/user-attachments/assets/dd2f3a00-0bee-42c8-a589-00f2e1dee462" />

## Makna Nama CivicTrace

- **Civic** = Warga negara, masyarakat, atau kepentingan publik.
- **Trace** = Melacak, menelusuri, atau memantau perkembangan.

Secara keseluruhan, **CivicTrace** menggambarkan sebuah platform yang membantu masyarakat dan pengelola memantau kondisi serta menelusuri riwayat infrastruktur publik secara transparan.

---

## Dikembangkan oleh Tim TechSquad

**Anggota Tim:**

1. Salsa Sabila Humaira
2. Faith Haziq Shabiran Cesaello
3. Hadziq Nadhiril Afkar Haqiqi

---

## Akun Uji Coba (Demo)

Untuk memudahkan penjurian dan pengujian fitur aplikasi pada halaman `/login`:

| Role          | Email                   | Password                   |
| ------------- | ----------------------- | -------------------------- |
| Administrator | `admin@civictrace.id`   | `Pembuatancivictrace.com01` |
| Masyarakat    | `faithgaming@gmail.com` | `faithgaming`              |

---

## 01. CivicTrace

CivicTrace adalah platform web berbasis lokasi yang membantu masyarakat dan pemerintah Kota Banjar memantau, melaporkan, dan menangani kerusakan infrastruktur publik (jalan, jembatan, drainase, lampu jalan, dan trotoar). Aplikasi ini menggabungkan peta interaktif, riwayat insiden per lokasi, bukti foto sebelum dan sesudah, serta antrean penanganan yang terstruktur.

**Gambaran umum:** CivicTrace memetakan titik infrastruktur di Kota Banjar, mencatat setiap insiden kerusakan dan perbaikan pada lokasi yang sama (*One Location, One History*), menyimpan bukti foto sebelum dan sesudah penanganan, serta menyediakan antrean verifikasi dan penanganan untuk pengelola. Sistem juga menandai lokasi dengan masalah berulang agar prioritas penanganan dapat ditentukan berdasarkan data.

---

## 02. Latar Belakang

Infrastruktur publik seperti jalan, jembatan, drainase, lampu jalan, dan trotoar merupakan urat nadi aktivitas masyarakat Kota Banjar. Pada praktiknya, informasi kondisi infrastruktur sering tersebar: laporan warga masuk melalui kanal yang berbeda, dokumentasi foto tidak terpusat, dan riwayat perbaikan sulit ditelusuri. Akibatnya, kerusakan yang sama dapat dilaporkan berulang tanpa tindak lanjut yang terukur, serta sulit membandingkan kondisi sebelum dan sesudah perbaikan.

CivicTrace dibuat untuk menyatukan pelaporan warga, verifikasi administrator, penanganan lapangan, dan dokumentasi bukti dalam satu platform yang dapat diakses publik sekaligus dikelola oleh pemerintah.

---

## 03. Problem Statement

**Identifikasi masalah**

1. Laporan kerusakan infrastruktur tersebar di banyak kanal dan tidak terpusat.
2. Tidak ada riwayat kerusakan per lokasi yang konsisten (*One Location, One History*).
3. Bukti visual sebelum/sesudah perbaikan tidak terdokumentasi dengan baik.
4. Status penanganan tidak transparan bagi masyarakat.
5. Masalah berulang sulit dideteksi karena data tidak terhubung.

**Akar penyebab**

- Proses pelaporan manual dan tidak terstandar.
- Tidak ada sistem informasi geospasial yang mengikat laporan ke titik lokasi.
- Tidak ada alur verifikasi dan penanganan yang terstruktur.
- Dokumentasi foto tidak disimpan bersama data lokasi.

**Dampak**

- Respon penanganan lambat dan tidak terukur.
- Masyarakat tidak tahu status laporan mereka.
- Anggaran dan sumber daya dapat terbuang untuk menangani lokasi yang sama berulang kali.
- Kepercayaan publik terhadap layanan pemerintah menurun.

**Pihak yang terdampak**

- Masyarakat Kota Banjar (pengguna jalan dan infrastruktur).
- Administrator/pengelola infrastruktur pemerintah daerah.
- Tim lapangan (Bina Marga/PUPR) yang melakukan perbaikan.
- Pimpinan daerah yang membutuhkan data untuk pengambilan keputusan.

---

## 04. Tujuan dan Manfaat

**Tujuan pengembangan**

1. Menyediakan kanal pelaporan kerusakan infrastruktur yang mudah digunakan masyarakat.
2. Membangun basis data infrastruktur berbasis lokasi (peta) untuk Kota Banjar.
3. Mencatat riwayat insiden per lokasi secara kronologis.
4. Menyediakan alur verifikasi, penanganan, dan penyelesaian yang terstruktur.
5. Mendokumentasikan bukti foto sebelum dan sesudah perbaikan.
6. Mendeteksi lokasi dengan masalah berulang untuk prioritas penanganan.

**Manfaat untuk masyarakat**

- Dapat melapor kerusakan dengan foto dan titik lokasi.
- Dapat memantau status laporan secara transparan.
- Dapat melihat riwayat dan bukti perbaikan infrastruktur.

**Manfaat untuk pemerintah**

- Data infrastruktur terpusat dan terpetakan.
- Antrean laporan terstruktur (belum diverifikasi, sedang diproses, selesai).
- Bukti visual untuk akuntabilitas penanganan.
- Deteksi masalah berulang untuk perencanaan pemeliharaan.

---

## 05. Solusi yang Ditawarkan

CivicTrace menjawab setiap permasalahan dengan fitur berikut:

| Permasalahan                      | Solusi CivicTrace                                                                          |
| --------------------------------- | ------------------------------------------------------------------------------------------ |
| Laporan tersebar                  | Form lapor kerusakan terpusat dengan foto kamera langsung dan koordinat GPS.               |
| Tidak ada riwayat per lokasi      | Model *One Location, One History*: setiap insiden ditautkan ke lokasi.                     |
| Bukti visual tidak terdokumentasi | Penyimpanan foto sebelum/sesudah perbaikan per lokasi dengan slider perbandingan.          |
| Status tidak transparan           | Alur 4 tahap status dan panel publik yang terkurasi (sedang diproses hingga selesai).      |
| Masalah berulang tidak terdeteksi | Aturan berulang: lokasi dengan ≥2 insiden kerusakan dan belum selesai ditandai "Berulang". |

---

## 06. Keunikan dan Inovasi

1. **One Location, One History:** Semua insiden kerusakan dan perbaikan pada satu lokasi tersimpan dalam satu riwayat kronologis.
2. **Bukti kamera langsung:** Foto laporan warga wajib diambil langsung dari kamera perangkat (`getUserMedia`, tanpa unggah file galeri) untuk menjaga keaslian bukti lapangan.
3. **Bukti sebelum/sesudah interaktif:** Slider perbandingan foto sebelum dan sesudah perbaikan yang responsif di desktop maupun ponsel.
4. **Deteksi masalah berulang:** Aturan transparan (≥2 insiden kerusakan dan belum selesai) untuk menandai lokasi prioritas.
5. **Pembatasan wilayah:** Form laporan memvalidasi koordinat agar berada di dalam batas wilayah Kota Banjar (*bounding box*).
6. **Real-time:** Pembaruan data infrastruktur disiarkan langsung melalui Server-Sent Events (SSE).
7. **Isolasi hak akses & integritas data:** Pemisahan ketat antara tamu, warga terdaftar, dan administrator resmi tunggal. Admin tidak dapat mengubah isi laporan asli warga, dan laporan berstatus `Selesai` dikunci permanen (`409 Conflict`).
8. **Bukti akuntabilitas:** Setiap perubahan status tercatat dengan waktu dan pelaku (*status history*).

---

## 07. Fitur Utama

### Landing Page (`/`)

- Hero Kota Banjar (*Banjar Patroman*) dengan navigasi konsisten dan URL bersih (*History API*).
- 4 kartu fitur utama (Peta Infrastruktur, Riwayat Infrastruktur, Perbandingan Bukti, Deteksi Masalah Berulang).
- Peta interaktif Kota Banjar dengan penanda kondisi (*Baik*, *Rusak ringan*, *Rusak berat*).
- Panel **Progres Penanganan & Penyelesaian Masalah** dengan ringkasan statistik aduan, pencarian, dan filter. Hanya menampilkan laporan yang sudah terverifikasi/sedang diproses (`Diverifikasi`, `Dalam Penanganan`) dan `Selesai` (laporan `Dilaporkan` dan `Ditolak` disembunyikan).
- FAQ.

### Mode Publik (Tamu / Tanpa Login)

- **Bukti Penanganan** (`/semua-laporan` atau `/bukti-penanganan`): galeri laporan selesai lengkap dengan slider Sebelum–Sesudah interaktif dan filter kategori/kecamatan.
- **Laporan Ulasan** (`/ulasan`): ringkasan rating kepuasan masyarakat, daftar ulasan warga, serta tombol suka (*like*) tanpa wajib login yang dibatasi **maksimal 1 kali per ulasan** melalui HMAC-SHA256 hash IP dan cookie `HttpOnly` (`ct_visitor`).
- **Detail & Riwayat Lokasi** (`/laporan/:id`): linimasa kronologis insiden, peta titik GPS pelapor, dan perbandingan foto. Alamat email pelapor otomatis disamarkan pada respons API publik.

### Mode Warga Terdaftar

- Semua akses publik (tanpa tombol/menu panel administrator).
- **Lapor Kerusakan** (`/kirim-laporan`): pilih 1 dari 5 kategori (*Jalan*, *Jembatan*, *Drainase*, *Lampu Jalan*, *Trotoar*), tingkat kerusakan, titik koordinat peta/GPS dalam wilayah Kota Banjar, serta pengambilan foto wajib langsung dari kamera perangkat.
- **Status Laporan Saya** (`/status-laporan`): pantau progres 4 tahap beserta kode tracking (`CT-YYYY-NNN`), serta edit detail laporan selama masih berstatus `Dilaporkan` (belum diverifikasi admin).
- Menulis ulasan baru pada halaman **Laporan Ulasan**.

### Mode Pengelola (Administrator)

Terisolasi penuh di `/admin/*` tanpa akses ke form pelaporan maupun penulisan ulasan warga:

- **Dashboard** (`/admin`): ringkasan metrik dan antrean laporan.
- **Manajemen Aduan** (`/admin/aduan`): daftar laporan masuk, filter status, dan ekspor CSV/Print.
- **Data Infrastruktur** (`/admin/infrastruktur`): kelola titik lokasi dan kategori, serta perbarui status penanganan dan unggah foto bukti sesudah (tanpa mengubah isi laporan asli warga; laporan `Selesai` terkunci permanen).
- **Verifikasi Laporan** (`/admin/verifikasi`): periksa detail + peta GPS laporan warga, terima laporan valid atau tolak dengan alasan yang jelas.
- **Riwayat Penyelesaian** (`/admin/riwayat`): arsip laporan yang telah ditangani.
- **Manajemen Pengguna** (`/admin/pengguna`): daftar akun terdaftar dengan kebijakan *single-admin* resmi CivicTrace (dikonfigurasi melalui `ADMIN_EMAIL`). Role terkunci (tidak dapat diubah menjadi admin), akun baru yang ditambahkan hanya berperan sebagai `Masyarakat`, dan akun administrator tidak dapat dihapus atau dinonaktifkan.
- **Pengaturan** (`/admin/pengaturan`): pengaturan profil dan kata sandi akun administrator.

### Status penanganan

`Dilaporkan` → `Diverifikasi` → `Dalam Penanganan` → `Selesai` (atau `Ditolak`).

---

## 08. Alur Kerja Sistem

**Perjalanan warga melapor**

1. Warga masuk atau mendaftar akun melalui `/login` (mendukung opsi *Ingat saya* / *Remember Me* selama 30 hari atau cookie sesi browser).
2. Warga membuka **Lapor Kerusakan** (`/kirim-laporan`).
3. Warga mengisi judul, deskripsi, kategori, kondisi, menentukan lokasi di peta/GPS, dan mengambil foto bukti langsung melalui kamera perangkat.
4. Sistem memvalidasi input, tipe foto, dan memastikan koordinat berada dalam wilayah Kota Banjar.
5. Laporan disimpan ke PostgreSQL dengan status `Dilaporkan` dan kode tracking (format `CT-YYYY-NNN`).
6. Warga memantau progres (dan dapat mengedit sebelum diverifikasi) melalui **Status Laporan Saya** (`/status-laporan`).

**Perjalanan administrator**

1. Admin masuk melalui `/login` dan otomatis diarahkan ke `/admin`.
2. Admin membuka **Verifikasi Laporan** (`/admin/verifikasi`) untuk memeriksa bukti foto dan titik GPS pelapor.
3. Admin menerima laporan valid (`Diverifikasi`) atau menolaknya (`Ditolak`) disertai alasan.
4. Pada **Data Infrastruktur** (`/admin/infrastruktur`), admin memperbarui tahap ke `Dalam Penanganan` hingga `Selesai`, menambahkan catatan tindak lanjut, dan mengunggah foto bukti sesudah perbaikan.
5. Saat status menjadi `Selesai`, kondisi lokasi diperbarui menjadi `Baik`, data otomatis **dikunci permanen**, dan tampil di halaman **Bukti Penanganan** publik.

**Proses data**

- Frontend (React SPA dengan routing bersih via History API di `src/utils/routes.js`) memanggil API melalui `/api` (diteruskan proxy Vite saat lokal dan rewrite `vercel.json` saat produksi).
- Backend Express memvalidasi sesi (cookie `HttpOnly` + `SameSite=Lax`), token CSRF (`X-CSRF-Token`), RBAC berbasis database, validasi input/foto, serta rate limiting.
- Data pengguna, sesi, infrastruktur, laporan, ulasan, dan data *like* disimpan di PostgreSQL dengan parameterized query (`$1, $2, ...`).
- Pembaruan data disiarkan secara real-time melalui SSE (`/api/infrastructures/stream` dan `/api/reports/stream`).

---

## 09. Target Pengguna

| Pengguna        | Deskripsi                | Hak akses                                                                                                                                    |
| --------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Tamu (Guest)    | Pengunjung tanpa akun.   | Melihat beranda, peta interaktif, progres publik terkurasi, Bukti Penanganan, detail riwayat lokasi, dan Laporan Ulasan (like 1× per ulasan). |
| Warga terdaftar | Masyarakat dengan akun.  | Semua akses tamu + mengirim laporan (kamera langsung), mengedit laporan sebelum diverifikasi, memantau Status Laporan Saya, dan menulis ulasan. |
| Administrator   | Pengelola infrastruktur. | Terisolasi di panel `/admin/*`: verifikasi, ubah status & unggah bukti penanganan, kelola data infrastruktur, pengguna, dan pengaturan.       |

---

## 10. Teknologi

### Frontend

- React 19
- Vite 6
- Tailwind CSS v4 (`@tailwindcss/vite`)
- Framer Motion
- Leaflet (Google Maps tile layer)
- Lucide React (ikon)
- `clsx`, `tailwind-merge`

### Backend

- Node.js (ESM)
- Express 4
- PostgreSQL (`pg`)
- `@node-rs/argon2` (hash password Argon2id)
- `cookie-parser`, `cors`, `helmet`
- `express-rate-limit`
- `zod` (validasi)
- `dotenv`

### Pengujian (Development)

- `node:test` + `supertest` (35 pengujian mencakup autentikasi, RBAC, kebijakan *single-admin*, guest like, penguncian laporan `Selesai`, sanitasi PII, dan proteksi SQL injection).

### Database

- PostgreSQL (lokal untuk pengembangan, Railway/managed PostgreSQL untuk produksi).
- Migrasi SQL otomatis di `server/db/migrations/`:
  - `001_auth.sql` — tabel pengguna, sesi, dan reset password.
  - `002_reports.sql` — tabel laporan dasar.
  - `003_infrastructures.sql` — tabel titik infrastruktur dan riwayat insiden (JSONB).
  - `004_reviews.sql` — tabel ulasan masyarakat.
  - `005_security_and_indexes.sql` — indeks performa dan penguatan keamanan.
  - `006_review_likes.sql` — tabel *like* ulasan per akun terdaftar.
  - `007_guest_review_likes.sql` — tabel *like* ulasan tamu (unique index per `visitor_hash` dan `ip_hash`).

### Tools & Scripts

- `npm run dev` — jalankan frontend + backend bersamaan.
- `npm run dev:web` — jalankan frontend Vite saja.
- `npm run build` — build produksi Vite ke folder `dist/`.
- `npm run preview` — pratinjau hasil build produksi.
- `npm run server` — jalankan backend Express saja.
- `npm run server:dev` — backend dengan mode `--watch`.
- `npm run db:migrate` — jalankan migrasi database PostgreSQL.
- `npm run seed:admin` — buat/perbarui akun administrator awal.
- `npm run test:server` — jalankan seluruh 35 pengujian backend.

### Cara Menjalankan Secara Lokal

1. Prasyarat: Node.js 18+, PostgreSQL.
2. Salin `.env.example` ke `.env` (root), lalu buat `server/.env` berisi `DATABASE_URL`, `SESSION_SECRET` (minimal 32 karakter saat `NODE_ENV=production`), `FRONTEND_URL=http://localhost:5173`, `BACKEND_URL=http://localhost:4000`, serta opsional `ADMIN_EMAIL` dan `ADMIN_PASSWORD`.
3. Instal dependensi:
   ```bash
   npm install
   ```
4. Jalankan migrasi:
   ```bash
   npm run db:migrate
   ```
5. (Opsional) Seed admin:
   ```bash
   npm run seed:admin
   ```
6. Jalankan aplikasi:
   ```bash
   npm run dev
   ```
   Frontend: `http://localhost:5173`, Backend: `http://localhost:4000`.
7. Uji backend & build produksi:
   ```bash
   npm run test:server
   npm run build
   ```

---

## 11. Arsitektur Sistem

```
┌─────────────┐     /api (proxy)     ┌────────────────┐     SQL      ┌──────────────┐
│  Browser    │ ───────────────────► │  Express API   │ ───────────► │  PostgreSQL  │
│  React SPA  │ ◄─────────────────── │  (Node.js)     │ ◄─────────── │              │
└─────────────┘   HttpOnly cookie    └────────────────┘              └──────────────┘
       │                                    │
       │  Server-Sent Events (SSE)          │  Helmet CSP + CSRF + Rate Limit
       └────────────────────────────────────┘
```

- **Frontend** (React SPA) berjalan di port 5173 (dev) atau di-deploy di Vercel, memanggil API via `/api`.
- **Proxy / Rewrite:** Vite meneruskan `/api` ke `localhost:4000` saat pengembangan; `vercel.json` meneruskan `/api` ke backend Railway di produksi.
- **Backend** Express menangani autentikasi, RBAC, laporan, infrastruktur, ulasan, dan SSE (juga dapat melayani `dist/` langsung saat deploy full-stack).
- **Sesi & Keamanan:** Cookie `HttpOnly` + token CSRF di header, hash password Argon2id, query PostgreSQL terparameterisasi, sanitasi URL foto, dan *rate limiter* terpisah per kategori endpoint.
- **Database** PostgreSQL sebagai sumber data tunggal (*single source of truth*) dengan migrasi otomatis saat boot.
- **Realtime** via SSE (`/api/infrastructures/stream` dan `/api/reports/stream`) untuk pembaruan data tanpa muat ulang manual.
- **Penyimpanan lokal** (`localStorage`) hanya digunakan untuk preferensi UI ringan (daftar kategori & arsip hapus lokal), bukan untuk menyimpan token sesi atau data laporan utama.

---

## 12. Struktur Folder

```
CivicTrace/
├── index.html
├── package.json
├── vite.config.js
├── vercel.json                 # Konfigurasi rewrite API & SPA Vercel
├── .env.example
├── .gitignore
├── README.md
├── public/
│   ├── favicon.svg
│   └── images/                 # Aset foto dokumentasi
├── src/
│   ├── App.jsx                 # Root tampilan & proteksi view (landing/login/app/admin)
│   ├── main.jsx
│   ├── index.css
│   ├── components/
│   │   ├── BanjarTileMap.jsx   # Peta interaktif Leaflet Kota Banjar
│   │   ├── BeforeAfterSlider.jsx # Slider perbandingan foto sebelum-sesudah
│   │   ├── CivicLogo.jsx
│   │   ├── StatusIndicator.jsx
│   │   ├── ui.jsx
│   │   ├── landing/            # Landing page, navbar, penjelajah peta & panel publik
│   │   ├── dashboard/          # Portal warga (form kamera, status, bukti, ulasan, detail)
│   │   ├── admin/              # Panel administrator (/admin/*)
│   │   ├── auth/               # Halaman login & pendaftaran
│   │   └── shared/             # Komponen bersama (reportUi, peta lokasi modal, dll.)
│   ├── context/
│   │   └── CivicContext.jsx    # State global, sinkronisasi SSE & sesi
│   ├── data/
│   │   └── seedData.js         # Konstanta wilayah (bounding box) & kategori default
│   ├── lib/
│   │   └── authApi.js          # Klien API frontend (fetch + CSRF token)
│   └── utils/                  # routes.js, civicMetrics.js, compressImage.js, formatters.js, cn.js
└── server/
    ├── index.js                # Entry point server & penegakan single-admin
    ├── app.js                  # Konfigurasi Express, Helmet CSP, CORS & routing
    ├── config/env.js           # Konfigurasi environment & redactDatabaseUrl
    ├── controllers/            # authController.js
    ├── data/                   # seedInfrastructures.js (opsional)
    ├── db/
    │   ├── index.js            # Pool PostgreSQL, transaksi & migrasi otomatis
    │   └── migrations/         # 001_auth.sql s/d 007_guest_review_likes.sql
    ├── middleware/             # authenticate, validate, rateLimit, errorHandler
    ├── models/                 # user, report, infra, review, session, passwordReset
    ├── routes/                 # auth, admin, report, infrastructure, review
    ├── services/               # authService, mailService, passwordService, realtimeService
    ├── validators/             # authValidators, infrastructureValidators
    ├── utils/                  # asyncHandler, crypto, errors
    ├── scripts/                # dev-all, migrate, seed-admin, seed-infrastructures
    └── tests/                  # auth, infra, rbac, security-validators (35 test)
```

---

## 13. Tampilan Aplikasi

Berikut halaman utama yang tersedia:

| Halaman                   | Path URL                           | Deskripsi                                                          |
| ------------------------- | ---------------------------------- | ------------------------------------------------------------------ |
| Landing Page              | `/`                                | Hero Kota Banjar, 4 fitur, peta interaktif, progres publik, FAQ.   |
| Login & Daftar            | `/login`                           | Form masuk (dengan *Ingat saya*) dan pendaftaran akun warga.       |
| Lapor Kerusakan           | `/kirim-laporan`                   | Form laporan warga dengan kamera langsung & titik GPS (perlu login). |
| Status Laporan Saya       | `/status-laporan`                  | Tracking 4 tahap & edit laporan sebelum diverifikasi (perlu login). |
| Bukti Penanganan          | `/semua-laporan`                   | Galeri laporan selesai dengan slider Sebelum–Sesudah interaktif.   |
| Laporan Ulasan            | `/ulasan`                          | Rating kepuasan & ulasan masyarakat (like 1× per pengunjung).      |
| Detail Infrastruktur      | `/laporan/:id`                     | Riwayat insiden kronologis per lokasi, peta GPS, dan bukti foto.   |
| Dashboard Admin           | `/admin`                           | Metrik ringkas dan antrean laporan.                                |
| Manajemen Aduan           | `/admin/aduan`                     | Daftar laporan, filter status, dan ekspor CSV/Print.               |
| Verifikasi Laporan        | `/admin/verifikasi`                | Verifikasi bukti foto dan lokasi GPS laporan (terima/tolak).       |
| Data Infrastruktur        | `/admin/infrastruktur`             | Kelola titik lokasi, ubah status penanganan & unggah bukti sesudah. |
| Riwayat Penyelesaian      | `/admin/riwayat`                   | Arsip laporan yang telah selesai ditangani.                        |
| Manajemen Pengguna        | `/admin/pengguna`                  | Kelola akun masyarakat (role administrator terkunci tunggal).      |
| Pengaturan                | `/admin/pengaturan`                | Pengaturan profil dan kata sandi administrator.                    |

Contoh aset visual yang tersedia di `public/images/`: `Banjar.jpg`, `road-before.jpg`, `bridge-before.jpg`, `drainage-before.jpg`, `street-good.jpg`, `hero-skyline.jpg`.

---

## 14. Dampak dan Pengembangan

**Potensi dampak**

- Meningkatkan transparansi penanganan infrastruktur publik.
- Mempercepat respon terhadap kerusakan melalui data terpusat dan terverifikasi.
- Menyediakan bukti visual autentik untuk akuntabilitas penanganan.
- Mendukung perencanaan pemeliharaan berbasis data (deteksi masalah berulang).

**Keterbatasan saat ini**

- Penyimpanan foto bukti masih menggunakan data terkompresi/URL di database (belum memakai object storage eksternal seperti S3/Cloudflare R2).
- Fitur pengambilan foto pelaporan warga mewajibkan izin kamera perangkat pada konteks aman (HTTPS atau `localhost`).
- Belum ada notifikasi otomatis (email/WhatsApp/push) kepada pelapor saat status laporan berubah.
- Cakupan validasi koordinat terbatas pada 4 kecamatan di Kota Banjar (*Banjar*, *Pataruman*, *Purwaharja*, *Langensari*).

**Roadmap pengembangan**

1. Unggah foto ke object storage eksternal (S3/Cloudflare R2/Supabase Storage) dan simpan URL-nya.
2. Notifikasi status laporan otomatis (email/WhatsApp) ke pelapor.
3. Dashboard analitik lanjutan dan ekspor laporan (PDF).
4. Dukungan multi-kota/multi-instansi.
5. Aplikasi mobile (PWA) untuk pelaporan di lapangan.
6. Integrasi dengan sistem pemerintah (e-government).

---

## 15. Kontribusi

Kontribusi sangat diterima. Panduan singkat:

1. Fork repositori ini.
2. Buat branch fitur: `git checkout -b feat/nama-fitur`.
3. Lakukan perubahan dan pastikan kode berjalan (`npm run dev`, `npm run test:server`).
4. Commit dengan pesan yang jelas.
5. Push dan buat Pull Request.

**Konvensi**

- Gunakan Bahasa Indonesia untuk teks antarmuka dan pesan pengguna.
- Ikuti struktur folder yang ada; tambahkan komponen di folder yang sesuai.
- Jaga konsistensi gaya (Tailwind utility classes, komponen fungsional React).
- Jangan commit file `.env` atau kredensial.

**Kontak & lisensi**

Proyek ini dikembangkan untuk mendukung transparansi infrastruktur publik Kota Banjar. Silakan gunakan dan kembangkan sesuai kebutuhan. (Tambahkan lisensi yang sesuai, misalnya MIT, bila diperlukan.)

---

Dibuat Oleh:TechSquad
