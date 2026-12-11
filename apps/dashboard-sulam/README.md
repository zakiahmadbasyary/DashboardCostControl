# Dashboard Evaluasi Sulam (`apps/dashboard-sulam`)

Sistem pemantauan biaya material bibit, tenaga kerja (upah), efisiensi penanaman, dan performa mandor untuk aktivitas **penyulaman tanaman nanas** (**Evaluasi Sulam**), berjalan pada **Port `3007`**.

---

## Tentang Sistem

`apps/dashboard-sulam` merupakan bagian dari kategori **Nanas** yang menyajikan dua sudut pandang analitik utama pada navbar tengah:
1. **Evaluasi Sulam Antar PG (`/api/sulam/antar-pg`)**: Perbandingan biaya material, upah, jumlah batang, jumlah TK, dan luas efektif antar Plantation Group (`PG1`, `PG2`, `PG3`).
2. **Evaluasi Sulam Antar Wilayah (`/api/sulam/antar-wilayah`)**: Analisis detail per wilayah serta pemeringkatan & rekapitulasi performa harian mandor (`batang_per_tk`) khusus untuk `PG1`.
- **Panel Admin (`/admin`)**: Unggah file Excel transaksi sulam, preview data hasil parsing & agregasi, serta reset database.
- **Indikator Terakhir Update**: Membaca `createdAt` terbaru pada tabel `sulam` (`GET /api/sulam/last-update`).

---

## Database & Daftar Tabel

Menggunakan **PostgreSQL** dengan **Prisma ORM** (`prisma/schema.prisma`, output client di `src/generated/client`). Terdapat **3 tabel**:

| No | Nama Tabel DB | Model Prisma | Relasi & Fungsi | Kolom Utama |
|----|---------------|--------------|-----------------|-------------|
| 1 | `summary_sulam` | `SummarySulam` | Agregat otomatis biaya & volume sulam per `{pg}-{wilayah}-{year}-{month}` (1:N ke `sulam`). | `kode` (PK), `pg`, `wilayah`, `year`, `month`, `material`, `upah`, `batang`, `jumlah_tk`, `luas` |
| 2 | `sulam` | `Sulam` | Seluruh transaksi detail hasil upload Excel + kolom derivasi (`jenis`, `pg`, `kode`, `key_mandor`). | `id_sulam` (BigInt PK), `tanggal_realisasi`, `spk_id`, `plantation_group`, `wilayah`, `lokasi`, `status_tanaman`, `tanggal_spk`, `kode_aktivitas`, `deskripsi`, `jenis_data`, `group_bahan_alat`, `kode_bahan_alat_lainlain`, `deskripsi_bahan_alat_lainlain`, `resource_bahan_alat`, `hasil_efektif`, `satuan_hasil`, `total_realisasi_biaya`, `referensi_lokasi`, `cost_center_name`, `cost_working_hour`, `indeks_biaya`, `mandor`, `pas_document`, `order_no`, `act_cost_group`, `jenis` (`Upah`/`Material`), `pg`, `year`, `month`, `kode` (FK -> `summary_sulam`), `key_mandor` (FK -> `data_mandor`) |
| 3 | `data_mandor` | `DataMandor` | Rekapitulasi performa mandor harian khusus `PG1` (1:N ke `sulam`). | `key_mandor` (PK `{YYYY-MM-DD}_{mandor}`), `tanggal_realisasi`, `mandor`, `pg`, `wilayah`, `year`, `month`, `tk`, `batang`, `batang_per_tk` |

---

## Mekanisme Update Data (Atomic Full Replace All)

Endpoint `POST /api/admin/upload` (mendukung unggahan file `multipart/form-data` max **50 MB** maupun payload JSON `{ data }`):

1. **Parsing & Derivasi Otomatis (`src/lib/sulamParser.ts`)**:
   - Menormalisasi `wilayah` dan menurunkan `pg` (`PG1`/`PG2`/`PG3`), `year`, `month`, dan `kode` agregasi.
   - Mengklasifikasikan `jenis_data` (`Upah`, `Upah (Reverse)`, `Material`, `Material (Reverse)`) menjadi `jenis` = `Upah` atau `Material`.
   - Mengisi nama `mandor` yang kosong apabila `spk_id` sama dengan baris lain yang memiliki nama mandor (*lookup* `spkToMandor`).
   - Menghitung seluruh agregasi `summary_sulam` dan `data_mandor` (khusus `PG1`) secara otomatis dari baris transaksi valid.
2. **Pola Penyimpanan — ATOMIC FULL REPLACE ALL**:
   Di dalam satu transaksi Prisma (`timeout: 90 detik`), sistem selalu **mengganti total** isi ketiga tabel:
   1. `deleteMany()` pada `sulam` (tabel anak).
   2. `deleteMany()` pada `summary_sulam` dan `data_mandor` (tabel induk).
   3. Mengisi ulang `summary_sulam` dan `data_mandor`.
   4. Mengisi ulang `sulam` secara batch per **500 baris** (`createMany`).
   > **Penting**: Karena modenya *Full Replace All*, setiap file Excel yang diunggah harus berisi keseluruhan dataset sulam yang ingin ditampilkan di dashboard (bukan upload selisih/parsial bulanan).

### Reset Data (`POST /api/admin/reset`)
Menghapus seluruh baris di tabel `sulam`, `summary_sulam`, dan `data_mandor` dalam satu transaksi Prisma.

---

## Tech Stack, API & Konfigurasi

- **Framework**: Next.js `16.3.1`, React `19.2.8`, Prisma `^6.4.0`, `recharts`, `xlsx`
- **API Routes**:
  - Admin: `/api/admin/upload`, `/api/admin/preview`, `/api/admin/reset`, `/api/admin/template`
  - Sulam: `/api/sulam/antar-pg`, `/api/sulam/antar-wilayah`, `/api/sulam/last-update`
  - Auth: `/api/auth/logout`

### Environment Variables (`.env`)
Lihat `apps/dashboard-sulam/.env.example`:
- `DATABASE_URL`: String koneksi PostgreSQL (contoh `schema=sulam`).
- `NEXT_PUBLIC_*_URL`: URL navigasi portal & modul lain.

### Menjalankan Aplikasi
```bash
npx prisma generate --schema=apps/dashboard-sulam/prisma/schema.prisma
npx prisma db push --schema=apps/dashboard-sulam/prisma/schema.prisma
npm run dev:sulam   # Port 3007
```
