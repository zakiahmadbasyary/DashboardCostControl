# Dashboard OPEX (`apps/dashboard-opex`)

Sistem pemantauan dan pengendalian beban operasional (**OPEX — Operating Expenditure**) untuk Plantation Group 1 serta komparasi realisasi antar Plantation Group (**PG 1, PG 2, PG 3**), pada kategori **Overhead**, berjalan pada **Port `3004`**.

---

## Tentang Sistem

`apps/dashboard-opex` membandingkan biaya aktual (`DataActual` dalam IDR/USD per PG) terhadap anggaran (`DataBudget` lintas PG) berdasarkan Cost Center dan Cost Element 2 (`CE2`):
- **Kategori Modul**: Overhead (Mini sidebar & drawer kontekstual 3 modul Overhead).
- **Sub-Menu Halaman Utama**:
  1. **OPEX PG1 (`/api/dashboard/summary-monthly`, `cost-centers`, `cost-elements`, `activities`, `filters`)**: Ringkasan bulanan, detail per Cost Center, Cost Element, dan rincian aktivitas/dokumen transaksi.
  2. **Komparasi Antar PG (`/api/dashboard/trend-pg`)**: Tren dan perbandingan realisasi OPEX antar PG (`PG1`, `PG2`, `PG3`).
- **Panel Admin (`/admin`)**:
  - **Upload Excel**: Mendukung mode chunked anti-timeout untuk `Data Actual` dan `Data Budget`.
  - **Preview & Pengaturan Visibilitas**: Melihat isi tabel (`summary`, `actual`, `budget`, `master_cc`, `master_ce2`) serta mengatur toggle `isview` agar Cost Center / CE2 tertentu tampil atau disembunyikan dari dashboard tanpa menghapus datanya.

---

## Database & Daftar Tabel

Menggunakan **PostgreSQL** dengan **Prisma ORM** (`prisma/schema.prisma`, output client di `src/generated/client`). Terdapat **5 tabel**:

| No | Nama Tabel DB | Model Prisma | Relasi & Fungsi | Kolom Utama |
|----|---------------|--------------|-----------------|-------------|
| 1 | `mastersheet_costcenter` | `MastersheetCostcenter` | Master Cost Center unik + flag visibilitas (1:N ke `data_actual`, `data_budget`, `summary`). | `costcenter` (PK), `deskripsi_costcenter`, `isview` (Boolean, default `true`), `created_at`, `updated_at` |
| 2 | `mastersheet_ce2` | `MastersheetCe2` | Master Cost Element 2 unik + flag visibilitas (1:N ke `data_actual`, `data_budget`, `summary`). | `ce2` (PK), `deskripsi_ce2`, `isview` (Boolean, default `true`), `created_at`, `updated_at` |
| 3 | `data_actual` | `DataActual` | Transaksi realisasi aktual OPEX dari Excel sumber (memiliki kolom `pg`). | `id_actual` (BigInt PK), `kode` (`{period}{costcenter}{ce2}{pg}`), `costcenter` (FK), `deskripsi_costcenter`, `cost_control`, `cost_description`, `idr_act`, `object_currency`, `usd_act`, `notes`, `ce2` (FK), `deskripsi_ce2`, `total_quantity`, `posted_unit_of_meas`, `document_number`, `document_date`, `posting_date`, `period` (1–12), `pg`, `grouping_departement`, `subgrup`, `grup_exp`, `jenis_biaya`, `ce_grup`, `grup_aktivitas`, `mapping_biaya` |
| 4 | `data_budget` | `DataBudget` | Data anggaran OPEX dari Excel sumber (tanpa kolom `pg`, berlaku lintas PG). | `id_budget` (BigInt PK), `kode` (`{period}{costcenter}{ce2}`), `costcenter` (FK), `deskripsi_costcenter`, `ce2` (FK), `deskripsi_ce2`, `amount_idr`, `amount_usd`, `month`, `period` (1–12), `bbp`, `group_exp` |
| 5 | `summary` | `Summary` | Tabel ringkasan agregasi Actual vs Budget per PG dan periode. | `kode` (PK `{periode}{costcenter}{ce2}{pg}`), `periode`, `costcenter` (FK), `deskripsi_costcenter`, `ce2` (FK), `deskripsi_ce2`, `pg`, `nilai_actual`, `nilai_budget`, `variance` (`((actual - budget) / budget) * 100`). Unique `[periode, costcenter, ce2, pg]` |

---

## Mekanisme Update Data (Replace Transaksi + Upsert Master + Rebuild Summary)

### 1. Upload Data Excel (`POST /api/admin/upload`)
Mendukung **2 mode pengiriman**: **Mode Chunked JSON** (`application/json` per batch dengan flag `isFirstChunk` / `isLastChunk` agar aman dari timeout) dan **Mode Monolithic Binary/FormData** (max **25 MB**, `.xlsx`/`.xls`/`.csv`):

- **`data_actual` (`actual`) — Mode FULL REPLACE**:
  - Pada batch pertama (`isFirstChunk = true` atau upload langsung), seluruh isi `data_actual` dihapus (`deleteMany()`), kemudian data baru dimasukkan per chunk 1.000 baris.
- **`data_budget` (`budget`) — Mode FULL REPLACE**:
  - Pada batch pertama, seluruh isi `data_budget` dihapus (`deleteMany()`), lalu data baru dimasukkan per chunk 1.000 baris.
- **`mastersheet_costcenter` & `mastersheet_ce2` — Mode UPSERT**:
  - Setiap upload `actual` atau `budget` otomatis melakukan `upsert` pada master `costcenter` dan `ce2`: memperbarui deskripsi jika sudah ada (tetap mempertahankan nilai `isview` existing) atau membuat master baru dengan `isview: true`.
- **Rebuild Otomatis Tabel `summary` (`rebuildSummaryTable`)**:
  - Setelah batch terakhir selesai (`isLastChunk = true`), sistem melakukan agregasi ulang `data_actual` (`SUM(idr_act)`) dan `data_budget` (`SUM(amount_idr)`), menghitung `variance`, lalu me-**replace** seluruh tabel `summary` (`deleteMany()` + `createMany()`).

### 2. Pengaturan Visibilitas Master Data (`PATCH /api/admin/preview`)
Admin dapat mengubah kolom `isview` (`true` / `false`) **tanpa menghapus data transaksi**:
- Single toggle per `costcenter` atau `ce2`.
- Toggle per fungsi generik (`10PPGx*` / `10PSSx*`) yang memperbarui seluruh unit `PG1`, `PG2`, `PG3` sekaligus.
- Bulk toggle (`id: "all"`) untuk menampilkan atau menyembunyikan seluruh Cost Center / CE2 sekaligus.

### 3. Reset Tabel (`POST /api/admin/reset`)
- Reset `actual`: Menghapus seluruh baris `data_actual` dan mengeset `nilaiActual = null, variance = null` pada tabel `summary` (`updateMany`).
- Reset `budget`: Menghapus seluruh baris `data_budget` dan mengeset `nilaiBudget = null, variance = null` pada tabel `summary` (`updateMany`).

---

## Tech Stack, API & Konfigurasi

- **Framework**: Next.js `16.3.1`, React `19.2.8`, Prisma `^6.19.3`, `recharts`, `xlsx`
- **API Routes**:
  - Admin: `/api/admin/upload`, `/api/admin/preview` (`GET` & `PATCH`), `/api/admin/reset`, `/api/admin/template`
  - Dashboard: `/api/dashboard/summary-monthly`, `/api/dashboard/cost-centers`, `/api/dashboard/cost-elements`, `/api/dashboard/activities`, `/api/dashboard/trend-pg`, `/api/dashboard/filters`
  - Auth: `/api/auth/logout`

### Environment Variables (`.env`)
Lihat `apps/dashboard-opex/.env.example`:
- `DATABASE_URL`: String koneksi PostgreSQL untuk database OPEX.
- `NEXT_PUBLIC_*_URL`: URL navigasi portal & modul lain.

### Menjalankan Aplikasi
```bash
npx prisma generate --schema=apps/dashboard-opex/prisma/schema.prisma
npx prisma db push --schema=apps/dashboard-opex/prisma/schema.prisma
npm run dev:opex   # Port 3004
```
