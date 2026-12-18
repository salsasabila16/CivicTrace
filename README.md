# CivicTrace — Public Infrastructure Intelligence

<div align="center">

**Platform Pelaporan dan Pemantauan Infrastruktur Publik Kota Banjar**

Dikembangkan oleh **Tim TechSquad**

</div>

---

## Makna Nama CivicTrace

- **Civic** berarti warga negara, masyarakat, atau kepentingan publik.
- **Trace** berarti melacak, menelusuri, atau memantau perkembangan.

CivicTrace merupakan platform yang membantu masyarakat dan pemerintah memantau kondisi serta menelusuri riwayat infrastruktur publik secara transparan.

## Tim Pengembang

**Tim TechSquad**

1. Salsa Sabila Humaira
2. Faith Haziq Shabiran Cesaello
3. Hadziq Nadhiril Afkar Haqiqi

---

## 1. Tentang CivicTrace

CivicTrace adalah platform web berbasis lokasi yang membantu masyarakat dan pemerintah Kota Banjar memantau, melaporkan, dan menangani kerusakan infrastruktur publik, seperti:

- Jalan
- Jembatan
- Drainase
- Lampu jalan
- Trotoar

Aplikasi ini menggabungkan peta interaktif, riwayat insiden per lokasi, bukti foto sebelum dan sesudah perbaikan, serta antrean penanganan yang terstruktur.

Konsep utama CivicTrace adalah **One Location, One History**, yaitu setiap lokasi infrastruktur memiliki riwayat kerusakan dan perbaikan yang tersimpan secara kronologis.

## 2. Latar Belakang

Informasi mengenai kondisi infrastruktur publik sering tersebar di berbagai kanal. Dokumentasi foto tidak terpusat dan riwayat perbaikan sulit ditelusuri.

CivicTrace dikembangkan untuk menyatukan proses pelaporan masyarakat, verifikasi administrator, penanganan lapangan, dan dokumentasi bukti dalam satu platform.

## 3. Permasalahan

1. Laporan kerusakan infrastruktur tersebar di berbagai kanal.
2. Tidak tersedia riwayat kerusakan per lokasi yang konsisten.
3. Bukti foto sebelum dan sesudah perbaikan tidak terdokumentasi dengan baik.
4. Status penanganan kurang transparan.
5. Masalah kerusakan berulang sulit dideteksi.

## 4. Tujuan dan Manfaat

### Tujuan

- Menyediakan kanal pelaporan kerusakan infrastruktur.
- Membangun database infrastruktur berbasis lokasi.
- Mencatat riwayat kerusakan secara kronologis.
- Menyediakan proses verifikasi dan penanganan.
- Mendokumentasikan bukti sebelum dan sesudah perbaikan.
- Mendeteksi kerusakan berulang.

### Manfaat bagi masyarakat

- Melaporkan kerusakan dengan foto dan titik lokasi.
- Memantau status laporan.
- Melihat riwayat perbaikan infrastruktur.

### Manfaat bagi pemerintah

- Data infrastruktur terpusat.
- Antrean laporan lebih terstruktur.
- Dokumentasi visual untuk akuntabilitas.
- Membantu menentukan prioritas perbaikan.

## 5. Fitur Utama

### Landing Page
- Hero Kota Banjar.
- Pratinjau peta interaktif.
- Kartu fitur.
- Perbandingan foto sebelum dan sesudah.
- FAQ.

### Mode Publik
- Ringkasan kondisi infrastruktur.
- Peta Infrastruktur Kota Banjar.
- Form pelaporan kerusakan.
- Riwayat dan pola kerusakan.
- Laporan ulasan.

### Mode Warga Terdaftar
- Seluruh fitur publik.
- Status laporan pribadi.
- Tracking code.
- Melihat semua laporan publik.

### Mode Administrator
- Dashboard administrator.
- Manajemen laporan.
- Verifikasi laporan.
- Penanganan dan penyelesaian.
- Manajemen data infrastruktur.
- Riwayat penyelesaian.
- Manajemen pengguna.
- Pengaturan akun.
- Cadangan data JSON.

## 6. Alur Status Laporan

```text
Dilaporkan
    |
    v
Diverifikasi
    |
    v
Dalam Penanganan
    |
    v
Selesai
```

Laporan juga dapat ditolak oleh administrator dengan menyertakan alasan penolakan.

## 7. Teknologi yang Digunakan

### Frontend

- React 19
- Vite 6
- Tailwind CSS v4
- Framer Motion
- Leaflet
- Esri World Street Map
- Recharts
- Lucide React

### Backend

- Node.js
- Express 4
- PostgreSQL
- Argon2
- Cookie Parser
- CORS
- Helmet
- Express Rate Limit
- Zod
- Google Auth Library
- Dotenv

### Database

Menggunakan PostgreSQL, baik secara lokal maupun melalui Supabase.

Migrasi database berada di:

```text
server/db/migrations/
```

## 8. Arsitektur Sistem

```text
+------------------+
|     Browser      |
|     React SPA    |
+------------------+
         |
         | API Request
         v
+------------------+
|   Express API    |
|     Node.js      |
+------------------+
         |
         | SQL Query
         v
+------------------+
|    PostgreSQL    |
|     Database     |
+------------------+
```

Frontend menggunakan React sebagai antarmuka pengguna, sedangkan backend Express menangani autentikasi, laporan, data infrastruktur, dan pembaruan real-time melalui Server-Sent Events (SSE).

## 9. Cara Instalasi

### Persyaratan

Pastikan perangkat sudah memiliki:

- Node.js versi 18 atau lebih baru.
- PostgreSQL.
- npm.

### Langkah 1 — Clone Repository

```bash
git clone URL_REPOSITORY
```

Masuk ke folder project:

```bash
cd CivicTrace
```

### Langkah 2 — Instal Dependensi

```bash
npm install
```

### Langkah 3 — Konfigurasi Environment

Salin file `.env.example` menjadi `.env` pada root project dan siapkan konfigurasi `server/.env`.

Isi konfigurasi yang diperlukan, seperti:

```env
DATABASE_URL=your_database_url
SESSION_SECRET=your_session_secret
```

Sesuaikan konfigurasi dengan database yang digunakan.

### Langkah 4 — Migrasi Database

```bash
npm run db:migrate
```

### Langkah 5 — Seed Administrator

```bash
npm run seed:admin
```

Langkah ini bersifat opsional.

### Langkah 6 — Jalankan Aplikasi

```bash
npm run dev
```

Aplikasi dapat diakses melalui:

| Bagian | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend | http://localhost:4000 |

## 10. Perintah yang Tersedia

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Menjalankan frontend dan backend |
| `npm run build` | Build frontend untuk produksi |
| `npm run server` | Menjalankan backend |
| `npm run server:dev` | Backend dengan mode watch |
| `npm run db:migrate` | Menjalankan migrasi database |
| `npm run seed:admin` | Membuat data administrator |
| `npm run test:server` | Menjalankan pengujian server |

## 11. Struktur Folder

```text
CivicTrace/
├── index.html
├── package.json
├── vite.config.js
├── .env.example
├── public/
│   ├── favicon.svg
│   └── images/
├── assets/
├── src/
│   ├── App.jsx
│   ├── main.jsx
│   ├── index.css
│   ├── components/
│   │   ├── landing/
│   │   ├── dashboard/
│   │   ├── admin/
│   │   ├── auth/
│   │   └── shared/
│   ├── context/
│   │   └── CivicContext.jsx
│   ├── data/
│   │   └── seedData.js
│   └── lib/
│       └── authApi.js
└── server/
    ├── index.js
    ├── app.js
    ├── config/
    ├── db/
    │   ├── index.js
    │   └── migrations/
    ├── models/
    ├── routes/
    ├── controllers/
    ├── middleware/
    ├── services/
    ├── validators/
    ├── utils/
    ├── scripts/
    └── tests/
```

## 12. Keunikan CivicTrace

1. **One Location, One History** — Setiap lokasi mempunyai riwayat kerusakan dan perbaikan.
2. **Before & After Evidence** — Menampilkan perbandingan foto sebelum dan sesudah perbaikan.
3. **Deteksi Kerusakan Berulang** — Menandai lokasi dengan minimal dua insiden yang belum selesai.
4. **Pembatasan Wilayah** — Pelaporan dibatasi pada wilayah Kota Banjar.
5. **Real-time Update** — Pembaruan data menggunakan Server-Sent Events.
6. **Multi-Level Access** — Hak akses tamu, warga, dan administrator.
7. **Status History** — Perubahan status tercatat berdasarkan waktu dan pelaku.

## 13. Pengembangan Selanjutnya

- Integrasi penyimpanan foto menggunakan Supabase Storage atau S3.
- Notifikasi laporan melalui email atau WhatsApp.
- Dashboard analitik lanjutan.
- Ekspor laporan PDF.
- Dukungan multi-kota.
- Pengembangan aplikasi mobile.
- Integrasi dengan sistem pemerintahan.

## 14. Kontribusi

Kontribusi untuk pengembangan CivicTrace sangat terbuka.

1. Fork repository.
2. Buat branch fitur baru.
3. Lakukan perubahan kode.
4. Jalankan pengujian.
5. Commit perubahan.
6. Buat Pull Request.

## 15. Lisensi

CivicTrace dikembangkan oleh Tim TechSquad untuk mendukung transparansi dan pemantauan infrastruktur publik di Kota Banjar.

---

**Dibuat oleh: Tim TechSquad**

*CivicTrace — Tracking Infrastructure, Building Transparency.*
