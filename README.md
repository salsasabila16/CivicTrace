# CivicTrace — Public Infrastructure Intelligence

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
| Laporan tersebar                  | Form lapor kerusakan terpusat dengan foto dan koordinat.                                   |
| Tidak ada riwayat per lokasi      | Model *One Location, One History*: setiap insiden ditautkan ke lokasi.                     |
| Bukti visual tidak terdokumentasi | Penyimpanan foto sebelum/sesudah perbaikan per lokasi.                                     |
| Status tidak transparan           | Antrean 3 tahap dan halaman riwayat yang dapat diakses publik.                             |
| Masalah berulang tidak terdeteksi | Aturan berulang: lokasi dengan ≥2 insiden kerusakan dan belum selesai ditandai "Berulang". |

---

## 06. Keunikan dan Inovasi

1. **One Location, One History:** Semua insiden kerusakan dan perbaikan pada satu lokasi tersimpan dalam satu riwayat kronologis.
2. **Bukti sebelum/sesudah:** Slider perbandingan foto sebelum dan sesudah perbaikan pada antarmuka.
3. **Deteksi masalah berulang:** Aturan transparan (≥2 insiden kerusakan dan belum selesai) untuk menandai lokasi prioritas.
4. **Pembatasan wilayah:** Form laporan membatasi koordinat ke wilayah Kota Banjar (bounding box).
5. **Real-time:** Pembaruan data infrastruktur melalui Server-Sent Events (SSE).
6. **Akses berjenjang:** Mode tamu, warga terdaftar, dan administrator dengan hak akses berbeda.
7. **Bukti akuntabilitas:** Setiap perubahan status tercatat dengan waktu dan pelaku (*status history*).

---

## 07. Fitur Utama

### Landing Page

- Hero Kota Banjar (Banjar Patroman) dengan pratinjau peta interaktif.
- 4 kartu fitur, termasuk slider perbandingan bukti Sebelum/Sesudah.
- Penjelajah peta (Map Explorer) dengan filter kondisi.
- FAQ.

### Mode Publik (Warga/Tamu)

- Ringkasan kondisi infrastruktur (metrik dan grafik).
- Peta Infrastruktur Kota Banjar (Leaflet + Esri World Street Map).
- Form Lapor Kerusakan: unggah foto, pilih titik peta / koordinat manual / GPS, dengan pembatasan wilayah Kota Banjar.
- Halaman Riwayat & Pola (tren bulanan, distribusi kategori, hotspot kecamatan).
- Laporan Ulasan (penilaian penanganan).

### Mode Warga Terdaftar

- Semua fitur publik.
- Status laporan saya (tracking code).
- Semua laporan publik.

### Mode Pengelola (Administrator)

- Dashboard administrator dengan metrik.
- Manajemen aduan (daftar laporan, filter status, ekspor CSV/Print).
- Verifikasi laporan (terima/tolak dengan alasan).
- Penanganan & penyelesaian (ubah tahap, unggah foto bukti).
- Data infrastruktur (tambah/edit/hapus titik, kategori).
- Riwayat penyelesaian (arsip + restore/hapus permanen).
- Manajemen pengguna dan pengaturan akun.
- Cadangan JSON (reset data demo).

### Status penanganan

`Dilaporkan` → `Diverifikasi` → `Dalam Penanganan` → `Selesai` (atau `Ditolak`).

---

## 08. Alur Kerja Sistem

**Perjalanan warga melapor**

1. Warga membuka aplikasi (mode tamu atau terdaftar).
2. Warga mengisi form lapor kerusakan: judul, deskripsi, kategori, kondisi, foto, lokasi (peta/koordinat/GPS).
3. Sistem memvalidasi bahwa koordinat berada dalam wilayah Kota Banjar.
4. Laporan disimpan sebagai insiden pada lokasi (baru atau existing).
5. Warga menerima kode tracking (format `CT-YYYY-NNN`).
6. Warga dapat memantau status laporan di "Status Laporan Saya".

**Perjalanan administrator**

1. Admin login melalui `/login`.
2. Admin membuka "Verifikasi Laporan" untuk memeriksa bukti dan lokasi.
3. Admin memverifikasi (terima) atau menolak (dengan alasan).
4. Laporan yang diterima masuk antrean "Penanganan & Penyelesaian".
5. Admin/petugas memperbarui tahap, mengunggah foto bukti, menambah catatan.
6. Saat selesai, status menjadi `Selesai`, kondisi lokasi menjadi `Baik`, foto bukti tersimpan.
7. Riwayat tersimpan untuk audit dan publikasi.

**Proses data**

- Frontend (React SPA) memanggil API melalui proxy Vite (`/api`).
- Backend Express memvalidasi sesi (cookie HttpOnly) dan CSRF.
- Data infrastruktur dan laporan disimpan di PostgreSQL.
- Pembaruan infrastruktur disiarkan via SSE ke klien yang terhubung.

---

## 09. Target Pengguna

| Pengguna        | Deskripsi                | Hak akses                                                                         |
| --------------- | ------------------------ | --------------------------------------------------------------------------------- |
| Tamu (Guest)    | Pengunjung tanpa akun.   | Lihat peta, ringkasan, semua laporan, riwayat.                                    |
| Warga terdaftar | Masyarakat dengan akun.  | Semua fitur tamu + lapor kerusakan + status laporan saya.                         |
| Administrator   | Pengelola infrastruktur. | Semua fitur warga + verifikasi, penanganan, manajemen data, pengguna, pengaturan. |

---

## 10. Teknologi

### Frontend

- React 19
- Vite 6
- Tailwind CSS v4 (`@tailwindcss/vite`)
- Framer Motion
- Leaflet + Esri World Street Map
- Recharts
- Lucide React (ikon)

### Backend

- Node.js (ESM)
- Express 4
- PostgreSQL (`pg`)
- `@node-rs/argon2` (hash password)
- `cookie-parser`, `cors`, `helmet`
- `express-rate-limit`
- `zod` (validasi)
- `google-auth-library` (OAuth Google)
- `dotenv`

### Database

- PostgreSQL (lokal atau Supabase).
- Migrasi SQL di `server/db/migrations/` (`001_auth.sql`, `002_reports.sql`, `003_infrastructures.sql`).

### Tools & Scripts

- `npm run dev` — jalankan frontend + backend bersamaan.
- `npm run build` — build produksi Vite.
- `npm run server` — jalankan backend saja.
- `npm run server:dev` — backend dengan watch.
- `npm run db:migrate` — jalankan migrasi.
- `npm run seed:admin` — seed akun admin.
- `npm run test:server` — uji server.

### Cara Menjalankan Secara Lokal

1. Prasyarat: Node.js 18+, PostgreSQL.
2. Salin `.env.example` ke `.env` (root) dan `server/.env`, lalu isi `DATABASE_URL` dan `SESSION_SECRET`.
3. Instal dependensi:
   ```
   npm install
   ```
4. Jalankan migrasi:
   ```
   npm run db:migrate
   ```
5. (Opsional) Seed admin:
   ```
   npm run seed:admin
   ```
6. Jalankan aplikasi:
   ```
   npm run dev
   ```
   Frontend: `http://localhost:5173`, Backend: `http://localhost:4000`.
7. Build produksi:
   ```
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
       │  Server-Sent Events (SSE)          │  Google OAuth (backend)
       └────────────────────────────────────┘
```

- **Frontend** (React SPA) berjalan di port 5173 (dev) dan memanggil API via `/api`.
- **Vite proxy** meneruskan `/api` ke backend `localhost:4000`.
- **Backend** Express menangani autentikasi, laporan, infrastruktur, dan SSE.
- **Sesi** disimpan di cookie HttpOnly + token CSRF di header.
- **Database** PostgreSQL dengan migrasi otomatis saat boot.
- **Realtime** via SSE (`/api/reports/stream`) untuk perubahan laporan dan infrastruktur.
- **Penyimpanan lokal** (localStorage) untuk cache frontend: kategori, laporan saya, laporan terhapus, data demo.

---

## 12. Struktur Folder

```
CivicTrace/
├── index.html
├── package.json
├── vite.config.js
├── .env.example
├── public/
│   ├── favicon.svg
│   └── images/                 # Aset foto dokumentasi
├── assets/                     # Aset brand (logo, ikon peta)
├── src/
│   ├── App.jsx                 # Routing tampilan (landing/login/app/admin)
│   ├── main.jsx
│   ├── index.css
│   ├── components/
│   │   ├── landing/            # Landing page & penjelajah peta
│   │   ├── dashboard/          # Tampilan warga
│   │   ├── admin/              # Panel administrator
│   │   ├── auth/               # Halaman login
│   │   └── shared/             # Komponen bersama (reportUi, dll.)
│   ├── context/
│   │   └── CivicContext.jsx    # State global & logika bisnis
│   ├── data/
│   │   └── seedData.js         # Data demo & konstanta wilayah
│   └── lib/
│       └── authApi.js          # Klien API autentikasi
├── server/
│   ├── index.js                # Entry point server
│   ├── app.js                  # Konfigurasi Express
│   ├── config/env.js           # Konfigurasi environment
│   ├── db/
│   │   ├── index.js            # Pool & migrasi
│   │   └── migrations/         # SQL migrasi
│   ├── models/                 # Akses data (user, report, infra, session, passwordReset)
│   ├── routes/                 # auth, admin, report, infrastructure
│   ├── controllers/            # authController
│   ├── middleware/             # auth, validate, rateLimit, errorHandler
│   ├── services/               # realtimeService
│   ├── validators/             # skema validasi
│   ├── utils/                  # helper
│   ├── scripts/                # dev-all, migrate, seed-admin
│   └── tests/                  # uji server
└── node_modules/
```

---

## 13. Tampilan Aplikasi

Berikut halaman utama yang tersedia (screenshot dapat ditambahkan di `docs/screenshots/`):

| Halaman                   | Deskripsi                                           |
| ------------------------- | --------------------------------------------------- |
| Landing Page              | Hero Kota Banjar, pratinjau peta, kartu fitur, FAQ. |
| Login                     | Form masuk dan daftar akun.                         |
| Dashboard Warga           | Ringkasan kondisi, peta infrastruktur, form lapor.  |
| Semua Laporan             | Daftar laporan publik dengan status dan bukti.      |
| Status Laporan Saya       | Tracking laporan milik pengguna.                    |
| Detail Infrastruktur      | Riwayat insiden per lokasi dan bukti foto.          |
| Dashboard Admin           | Metrik dan antrean laporan.                         |
| Verifikasi Laporan        | Verifikasi bukti dan lokasi laporan.                |
| Penanganan & Penyelesaian | Update tahap dan unggah bukti perbaikan.            |
| Data Infrastruktur        | Kelola titik dan kategori.                          |
| Riwayat Penyelesaian      | Arsip laporan selesai.                              |
| Manajemen Pengguna        | Kelola akun dan hak akses.                          |

Contoh aset visual yang tersedia di `public/images/`: `Banjar.jpg`, `road-before.jpg`, `bridge-before.jpg`, `street-good.jpg`, `hero-skyline.jpg`.

---

## 14. Dampak dan Pengembangan

**Potensi dampak**

- Meningkatkan transparansi penanganan infrastruktur publik.
- Mempercepat respon terhadap kerusakan melalui data terpusat.
- Menyediakan bukti visual untuk akuntabilitas.
- Mendukung perencanaan pemeliharaan berbasis data (deteksi berulang).

**Keterbatasan saat ini**

- Backend infrastruktur memerlukan autentikasi untuk akses data (endpoint `GET /api/infrastructures` dilindungi).
- Penyimpanan foto menggunakan URL (belum unggah file ke storage eksternal).
- Beberapa state frontend masih disimpan di localStorage (cache demo).
- Belum ada notifikasi (email/push) untuk perubahan status.
- Cakupan wilayah terbatas pada Kota Banjar.

**Roadmap pengembangan**

1. Unggah foto ke storage (S3/Supabase Storage) dan simpan URL.
2. Notifikasi status laporan (email/WhatsApp) ke pelapor.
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