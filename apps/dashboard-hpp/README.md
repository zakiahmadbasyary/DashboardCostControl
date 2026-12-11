# Dashboard HPP (`apps/dashboard-hpp`)

Sistem pelacakan dan analisis **Harga Pokok Produksi (HPP)** akhir panen perkebunan **Nanas Plantation Group 1 (PG 1)** untuk membandingkan realisasi biaya per lokasi, group biaya, jenis biaya, serta aktivitas terhadap budget per periode dan status tanaman. Berjalan pada **Port `3002`**.

---

## Tentang Sistem

`apps/dashboard-hpp` membantu tim Cost Control mengevaluasi komponen HPP dari tahap awal rawat hingga selesai panen:
- **Kategori Modul**: Nanas (Mini sidebar & drawer kontekstual 6 modul Nanas).
- **Fitur Utama**:
  - Ringkasan HPP & perbandingan realisasi vs budget (`/api/hpp/summary`, `/api/hpp`).
  - Rincian biaya HPP per lokasi, wilayah, periode, tahun, dan group biaya (`/api/hpp/lokasi`).
  - Pelacakan aktivitas perawatan & produksi terkait siklus tanam/forcing/panen (`/api/hpp/aktivitas`).
  - Panel Admin (`/admin`) untuk unggah Excel, preview tabel, dan reset data.
  - Indikator *Terakhir Update* membaca `createdAt` terbaru pada tabel `lokasiHPP` (`GET /api/hpp/last-update`).

---

## Database & Daftar Tabel

Menggunakan **PostgreSQL** dengan **Prisma ORM** (`prisma/schema.prisma`, output client di `src/generated/client`). Terdapat **4 tabel**:

| No | Nama Tabel DB | Model Prisma | Relasi & Fungsi | Kolom Utama |
|----|---------------|--------------|-----------------|-------------|
| 1 | `mastersheet` | `MasterSheet` | Master lokasi, siklus tanam, forcing, panen, & jenis bibit (1:N ke `lokasiHPP` & `aktivitasHPP`). | `id_master` (PK, format `{lokasi}_{tanggalRawat}`), `lokasi`, `wilayah`, `jenis_bibit`, `kelas_bibit`, `status` (default `NSSC`), `tanggal_rawat`, `tanggal_tanam`, `tanggal_forcing_standard`, `tanggal_ren_forcing`, `tanggal_real_forcing`, `tanggal_selesai_panen` |
| 2 | `budget` | `Budget` | Master anggaran berdasarkan `group`, `status`, dan `periode` (1:N ke `lokasiHPP`). | `id_budget` (PK), `group`, `status`, `periode` (Int), `budget` (Decimal 18,2) |
| 3 | `lokasiHPP` | `LokasiHPP` | Fakta biaya HPP per lokasi, periode, tahun, dan group biaya. | `id_lokasi_hpp` (PK), `id_master` (FK -> `mastersheet`), `lokasi`, `wilayah`, `id_budget` (FK -> `budget`), `periode`, `tahun`, `tanggal_rawat`, `status`, `jenis_bibit`, `kelas_bibit`, `qty_panen`, `luas_panen`, `luas_aktif`, `group`, `desc_group`, `jenis_biaya`, `biaya` |
| 4 | `aktivitasHPP` | `AktivitasHPP` | Detail aktivitas perawatan/produksi per `id_master` & lokasi. | `id_aktivitas` (PK), `id_master` (FK -> `mastersheet`), `lokasi`, `tanggal_mulai_rawat`, `tanggal_mulai_tanam`, `tanggal_forcing_standard`, `rencana_forcing`, `real_forcing`, `rencana_panen`, `aktivitas`, `biaya`, `hasil`, `UoM`, `group` |

> **Catatan Cascade Relasi**: `lokasiHPP` dan `aktivitasHPP` terhubung ke `mastersheet` (serta `lokasiHPP` ke `budget`) dengan `onDelete: Cascade`.

---

## Mekanisme Update Data ("Skema B": Upsert Master & Partial Replace Transaksi)

Endpoint `POST /api/admin/upload` menerima JSON array hasil parsing Excel dari sisi klien (`{ category, data }`) dan menerapkan strategi **Skema B**:

| Kategori Upload | Tabel Target | Mode Update | Cara Kerja Detail |
|-----------------|--------------|-------------|-------------------|
| `mastersheet` | `mastersheet` | **UPSERT (Update / Insert)** | Mencari berdasarkan `id_master` (atau fallback `{lokasi}_{tanggalRawat}`). Jika sudah ada, data lokasi/tanggal diperbarui; jika belum ada, ditambahkan baru. Data master lain tidak dihapus. |
| `budget` | `budget` | **UPSERT (Update / Insert)** | Mencari berdasarkan `id_budget` (atau fallback `B_{group}_{status}_P{periode}`). Memperbarui nominal `budget` / atribut jika ada, atau insert baru. |
| `lokasi` | `lokasiHPP` *(+ auto-upsert `mastersheet` & `budget`)* | **PARTIAL REPLACE per `(periode, tahun)`** | 1. Otomatis `upsert` record `mastersheet` dan `budget` (atau `B_AUTO_*`) bila belum ada agar FK valid.<br>2. Mendeteksi seluruh pasangan unik **`(periode, tahun)`** di dalam file Excel.<br>3. Menghapus data `lokasiHPP` lama **hanya untuk `(periode, tahun)` yang diupload** (`deleteMany`), lalu `createMany` batch baru per 1.000 baris. **Data periode/tahun lain tetap aman!** |
| `aktivitas` | `aktivitasHPP` *(+ auto-upsert `mastersheet`)* | **PARTIAL REPLACE per `id_master`** | 1. Otomatis `upsert` record `mastersheet` bila belum ada.<br>2. Mengumpulkan seluruh **`id_master`** unik dari file Excel.<br>3. Menghapus data `aktivitasHPP` lama **hanya untuk `id_master` yang ada di file** (`deleteMany`), lalu `createMany` batch baru per 1.000 baris. **Data `id_master` lain tidak terhapus!** |

### Reset Data (`POST /api/admin/reset`)
Mendukung pengosongan data (`deleteMany()`) per kategori (`mastersheet`, `budget`, `lokasi`, `aktivitas`) atau `all` (menghapus keempat tabel berurutan dari anak ke induk).

---

## Tech Stack, API & Konfigurasi

- **Framework**: Next.js `16.3.1`, React `19.2.8`, Prisma `^6.4.0`, `xlsx`, `tsx`
- **API Routes**:
  - Admin: `/api/admin/upload`, `/api/admin/preview`, `/api/admin/reset`, `/api/admin/template`
  - Dashboard: `/api/hpp`, `/api/hpp/summary`, `/api/hpp/lokasi`, `/api/hpp/aktivitas`, `/api/hpp/last-update`, `/api/hpp/seed`
  - Auth & Health: `/api/auth/logout`, `/api/db-check`, `/api/test-db`

### Environment Variables (`.env`)
Lihat `apps/dashboard-hpp/.env.example`:
- `DATABASE_URL`: String koneksi PostgreSQL untuk database HPP (`cost_control_db`).
- `NEXT_PUBLIC_*_URL`: URL navigasi portal & modul lain.

### Menjalankan Secara Lokal
```bash
npx prisma generate --schema=apps/dashboard-hpp/prisma/schema.prisma
npx prisma db push --schema=apps/dashboard-hpp/prisma/schema.prisma
npm run dev:hpp   # Port 3002
```

---

## Panduan Hosting & Deployment di VPS (Monorepo + PM2 + Nginx)

1. **Tarik pembaruan & atur `.env`** dengan `DATABASE_URL` PostgreSQL VPS.
2. **Install & Sync Prisma + Build**:
   ```bash
   npm install
   npx prisma generate --schema=apps/dashboard-hpp/prisma/schema.prisma
   npx prisma db push --schema=apps/dashboard-hpp/prisma/schema.prisma
   npx turbo build --filter=dashboard-hpp
   ```
3. **Jalankan via PM2 (Port `3002`)**:
   ```bash
   pm2 start "npm run start --workspace=apps/dashboard-hpp" --name "dashboard-hpp"
   pm2 save
   ```
4. **Reverse Proxy Nginx**: Arahkan `proxy_pass http://localhost:3002;` pada blok server domain HPP lalu jalankan `sudo nginx -t && sudo systemctl reload nginx`.
