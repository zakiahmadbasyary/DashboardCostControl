# Dashboard Evaluasi Weed Control (`apps/dashboard-weed-control`)

Sistem pemantauan dan evaluasi biaya pengendalian gulma (**Weed Control**) serta aplikasi herbisida/pestisida pada perkebunan **Nanas Plantation Group 1 (PG 1)**, mencakup analisis biaya per umur tanaman (Umur 1–20), timeline realisasi pekerjaan, rincian pemakaian material dinamis, dan rekap aktivitas. Berjalan pada **Port `3008`**.

---

## Tentang Sistem

`apps/dashboard-weed-control` menyediakan visualisasi dan tabel analitik detail untuk tim agronomi & Cost Control:
- **Kategori Modul**: Nanas (Mini sidebar & drawer kontekstual 6 modul Nanas).
- **Fitur Utama**:
  - Daftar lokasi kebun beserta siklus tanam, forcing, panen, luas, dan total biaya (`locations`, `location-detail`, `filters`).
  - Grafik tren biaya per umur tanaman (`Umur 1` s/d `Umur 20`) (`trend`).
  - Timeline aktivitas harian termasuk umur bernilai negatif (sebelum tanam/rawat) serta rincian pemakaian material/herbisida per transaksi (`timeline`, `materials`).
  - Rekapitulasi aktivitas per lokasi dan biaya per hektar (`activity-cost`).
  - Panel Admin (`/admin`) dengan dukungan **chunked upload** untuk file Excel berukuran besar, preview database, dan reset bertahap.
  - Indikator *Terakhir Update* membaca `mastersheet.updatedAt` terbaru (`GET /api/dashboard/last-update`).

---

## Database & Daftar Tabel

Menggunakan **PostgreSQL** dengan **Prisma ORM** (`prisma/schema.prisma`, output client di `src/generated/client`). Terdapat **5 tabel**:

| No | Nama Tabel DB | Model Prisma | Relasi & Fungsi | Kolom Utama |
|----|---------------|--------------|-----------------|-------------|
| 1 | `mastersheet` | `Mastersheet` | Induk 1 baris per lokasi unik (1:N ke `cost_umur`, `data_timeline`, `data_aktivitas`). | `lokasi` (PK), `status`, `wilayah`, `luas`, `jenis`, `kelas`, `mulai_rawat`, `mulai_tanam`, `forcing_standar`, `real_forcing`, `selesai_panen`, `umur_forcing`, `umur`, `total_cost`, `created_at`, `updated_at` |
| 2 | `cost_umur` | `CostUmur` | Hasil transformasi **wide-to-long** dari kolom `Umur 1` s/d `Umur 20` pada file Data Lokasi. | `id` (BigInt PK), `lokasi` (FK -> `mastersheet` Restrict), `umur` (1–20), `cost` (Decimal 18,2). Unique `[lokasi, umur]` |
| 3 | `data_timeline` | `DataTimeline` | Transaksi realisasi pekerjaan/aktivitas di lapangan (mendukung umur negatif). | `id` (BigInt PK), `lokasi` (FK -> `mastersheet` Restrict), `awal_rawat`, `aktivitas`, `tanggal_realisasi`, `umur`, `hasil`, `uom`, `tk`, `kapasitas_per_tk`, `total_cost`, `upah`, `charge`, `material` |
| 4 | `data_material` | `DataMaterial` | Hasil ekstraksi kolom-kolom material dinamis dari Excel Timeline (wide-to-long). | `id` (BigInt PK), `timeline_id` (FK -> `data_timeline` Cascade), `nama_material`, `quantity` (Decimal 18,4). Unique `[timeline_id, nama_material]` |
| 5 | `data_aktivitas` | `DataAktivitas` | Rekap aktivitas per lokasi dengan denormalisasi kolom lokasi & biaya/Ha. | `id` (BigInt PK), `lokasi` (FK -> `mastersheet` Restrict), `status`, `wilayah`, `luas`, `kelas`, `kode`, `aktivitas`, `biaya`, `biaya_per_ha`, `upah`, `charge`, `material`, `bibit`, `hasil`, `uom`, `activity_group` |

> **Aturan Khusus Parsing (`src/lib/weedControlParser.ts`)**: Angka `0` pada `cost_umur` dan `data_material` **tetap disimpan** ke database, sedangkan sel kosong atau tanda strip `"-"` diabaikan.

---

## Mekanisme Update Data (Chunked Upload: Upsert Lokasi + Replace Transaksi)

Endpoint `POST /api/admin/upload` menerima payload JSON bertahap (*chunked upload*) dari frontend dengan flag `isFirstChunk` dan `isLastChunk` untuk mencegah HTTP timeout:

| Kategori Upload | Tabel Target | Mode Update | Validasi & Cara Kerja Detail |
|-----------------|--------------|-------------|------------------------------|
| `lokasi` | `mastersheet` + `cost_umur` | **Hybrid (Upsert `mastersheet` + Replace `cost_umur`)** | • **Guard Relasi**: Pada `isFirstChunk`, menolak upload jika ada duplikasi `lokasi` di Excel, atau jika ada lokasi lama di DB yang masih direferensikan `data_timeline`/`data_aktivitas` namun hilang di file baru.<br>• **`mastersheet`**: Di-**upsert** per `lokasi` (memperbarui data lokasi lama dan menambah lokasi baru).<br>• **`cost_umur`**: Di-**replace** (`deleteMany({})` pada `isFirstChunk`, lalu `createMany` per 1.000 baris). |
| `timeline` | `data_timeline` + `data_material` | **FULL REPLACE** | • **Validasi FK**: Seluruh `lokasi` pada file wajib sudah ada di `mastersheet` (jika belum, upload ditolak).<br>• Pada `isFirstChunk`, **menghapus seluruh isi** `data_material` dan `data_timeline` (`deleteMany({})`), lalu menyisipkan batch baru (`createManyAndReturn`) beserta ekstraksi kolom material dinamis ke `data_material`. |
| `aktivitas` | `data_aktivitas` | **FULL REPLACE** | • Menyaring baris header berulang (`isHeaderRow`) di tengah Excel.<br>• Wajib seluruh `lokasi` sudah ada di `mastersheet`.<br>• Pada `isFirstChunk`, **menghapus seluruh isi** `data_aktivitas` (`deleteMany({})`), lalu menyisipkan data baru per 1.000 baris. |

### Reset Data (`POST /api/admin/reset`)
- `timeline`: Menghapus `data_material` lalu `data_timeline`.
- `aktivitas`: Menghapus `data_aktivitas`.
- `lokasi`: Menghapus `cost_umur` lalu `mastersheet` (**ditolak** jika masih ada data `data_timeline` atau `data_aktivitas` yang mereferensikannya).
- `all`: Menghapus ke-5 tabel secara aman sesuai urutan dependensi FK (`data_material` -> `data_timeline` -> `data_aktivitas` -> `cost_umur` -> `mastersheet`).

---

## Tech Stack, API & Konfigurasi

- **Framework**: Next.js `16.3.1`, React `19.2.8`, Prisma `^6.4.0`, `recharts`, `xlsx`
- **API Routes**:
  - Admin: `/api/admin/upload`, `/api/admin/preview`, `/api/admin/reset`, `/api/admin/template`
  - Dashboard: `/api/dashboard/locations`, `/api/dashboard/location-detail`, `/api/dashboard/trend`, `/api/dashboard/timeline`, `/api/dashboard/materials`, `/api/dashboard/activity-cost`, `/api/dashboard/filters`, `/api/dashboard/last-update`
  - Auth: `/api/auth/logout`

### Environment Variables (`.env`)
Lihat `apps/dashboard-weed-control/.env.example`:
- `DATABASE_URL`: String koneksi PostgreSQL untuk database Weed Control.
- `NEXT_PUBLIC_*_URL`: URL navigasi portal & modul lain.

### Menjalankan Aplikasi
```bash
npx prisma generate --schema=apps/dashboard-weed-control/prisma/schema.prisma
npx prisma db push --schema=apps/dashboard-weed-control/prisma/schema.prisma
npm run dev:weed-control   # Port 3008
```
