# Dashboard WIP (`apps/dashboard-wip`)

Sistem pemantauan **Work In Process (WIP) Accounting** untuk mengawasi biaya perawatan lokasi, perbandingan aktual terhadap standar SBT (*Standard Budget Target*), tren aktivitas, rincian kelengkapan, dan akumulasi pemakaian bahan pada perkebunan **Nanas Plantation Group 1 (PG 1)**. Berjalan pada **Port `3001`**.

---

## Tentang Sistem

`apps/dashboard-wip` menyajikan analitik operasional WIP secara publik sekaligus menyediakan panel admin (`/admin`) untuk unggah Excel, preview tabel, reset data, dan manajemen daftar hitam (*blacklist*) aktivitas yang dikecualikan:
- **Kategori Modul**: Nanas (Mini sidebar & drawer kontekstual 6 modul Nanas).
- **Fitur Dashboard Publik**:
  - Ringkasan KPI & perbandingan biaya lokasi vs nilai SBT (`locations`, `group-costs`, `trend`).
  - Analisis aktivitas dan riwayat realisasi (`activities`, `history-activities`).
  - Rincian kelengkapan material/resource dan akumulasi bahan per lokasi (`kelengkapan`, `akum-bahan`).
  - Filter pengecualian kode aktivitas berbasis tabel `excluded_activity`.
  - Indikator *Terakhir Update* yang membaca `createdAt` terbaru pada tabel `lokasi` (`GET /api/dashboard/last-update`).

---

## Database & Daftar Tabel

Menggunakan **PostgreSQL** dengan **Prisma ORM** (`prisma/schema.prisma`, client default `@prisma/client`). Terdapat **8 tabel**:

| No | Nama Tabel DB | Model Prisma | Relasi & Fungsi | Kolom Utama |
|----|---------------|--------------|-----------------|-------------|
| 1 | `mastersheet` | `MasterSheet` | Induk data lokasi kebun (1:N ke `lokasi`, `aktivitas`, `akum_bahan`). | `lokasi` (PK), `wilayah`, `luas`, `kode_bibit`, `jenis_bibit`, `kelas_bibit`, `created_at`, `updated_at` |
| 2 | `sbt` | `Sbt` | Master standar biaya SBT (1:N ke `lokasi`). | `kode_sbt` (PK), `nilai_sbt`, `status`, `pupuk`, `jenis`, `kelas`, `group_cost`, `umur` |
| 3 | `lokasi` | `Lokasi` | Detail cost aktual per lokasi, umur, group cost, dan kode SBT. | `id_lokasi` (PK), `lokasi` (FK -> `mastersheet`), `status`, `kode_sbt` (FK -> `sbt`), `umur`, `group_cost`, `keterangan_group_cost`, `cost`, `pupuk`, `created_at` |
| 4 | `aktivitas` | `Aktivitas` | Rekap biaya aktivitas perawatan per lokasi. | `id_aktivitas` (PK), `lokasi` (FK -> `mastersheet`), `kode`, `aktivitas`, `group_cost`, `keterangan_group_cost`, `biaya` |
| 5 | `history_aktivitas` | `HistoryAktivitas` | Riwayat transaksi detail per `row_labels` (charge, material, upah, total). | `row_labels` (PK), `tanggal_realisasi` (Excel serial int), `lokasi`, `kode_aktifitas`, `deskripsi`, `act_cost_group`, `satuan_hasil`, `cost_charge`, `hasil_charge`, `cost_material`, `hasil_material`, `cost_upah`, `hasil_upah`, `cost_total`, `hasil_total` |
| 6 | `kelengkapan` | `Kelengkapan` | Rincian pemakaian bahan/alat per `row_labels`. | `id` (PK), `row_labels`, `group`, `kode_bahan`, `deskripsi_bahan`, `satuan_hasil`, `sum_hasil`, `sum_resource`, `sum_biaya` |
| 7 | `akum_bahan` | `AkumBahan` | Akumulasi kuantitas material per lokasi. | `id` (PK), `lokasi` (FK -> `mastersheet`), `kode_material`, `deskripsi_material`, `quantity` |
| 8 | `excluded_activity` | `ExcludedActivity` | Blacklist kode aktivitas yang dikecualikan dari kalkulasi dashboard. | `id` (PK), `kode_aktivitas` (Unique), `deskripsi`, `is_active`, `created_at`, `updated_at` |

> **Catatan Cascade Relasi**: Relasi dari `lokasi`, `aktivitas`, dan `akum_bahan` ke `mastersheet` (serta `lokasi` ke `sbt`) menggunakan `onDelete: Cascade`.

---

## Mekanisme Update Data (Replace vs Upsert)

Pengelolaan data dilakukan melalui `/admin` (terintegrasi SSO Admin Pusat) dan endpoint API di `src/app/api/admin/`:

### 1. Upload File Excel (`POST /api/admin/upload`)
- **Format & Batas**: `.xlsx`, `.xls`, atau `.csv`, maksimal **50 MB**, dibaca menggunakan `XLSX.read(..., { dense: true })` (timeout transaksi hingga 5 menit).
- **Arsip File**: Setiap file yang diupload otomatis disimpan ke `STORAGE_PATH/excelWIP/<category>` (`./storage` default) dengan rotasi maksimal **3 file terbaru** (`src/lib/storage.ts`).
- **Pola Penyimpanan — FULL REPLACE**:
  Seluruh **7 kategori upload Excel** (`mastersheet`, `sbt`, `lokasi`, `aktivitas`, `history_aktivitas`, `kelengkapan`, `akum_bahan`) bekerja dengan mode **FULL REPLACE** di dalam transaksi Prisma: menghapus seluruh isi tabel target (`deleteMany()`) lalu memasukkan ulang data baru secara bertahap (`createMany` per 2.500–3.000 baris).
- **Aturan & Urutan Wajib**:
  1. **Deduplikasi internal**: `mastersheet` dideduplikasi berdasarkan `lokasi`, `sbt` berdasarkan `kode_sbt`, dan `history_aktivitas` berdasarkan `row_labels`.
  2. **Dependensi Foreign Key**: Kategori `lokasi`, `aktivitas`, dan `akum_bahan` **wajib** memiliki `mastersheet` terlebih dahulu; baris dengan `lokasi` yang tidak ada di `mastersheet` akan dilewati (*skip*).
  3. **Auto-create SBT saat upload `lokasi`**: Jika kombinasi `kode_sbt` hasil kalkulasi dari file `lokasi` belum ada di tabel `sbt`, sistem otomatis menyisipkannya (`createMany({ skipDuplicates: true })`, status `AUTO_GENERATED` / `DEFAULT_SBT`) agar FK tidak gagal.
  4. **Peringatan Urutan Upload**: Karena `mastersheet` memiliki `onDelete: Cascade` ke `lokasi`, `aktivitas`, dan `akum_bahan`, mengupload ulang `mastersheet` akan ikut mengosongkan tabel-tabel turunannya. Urutan upload yang disarankan: `mastersheet` -> `sbt` -> `lokasi` -> `aktivitas` -> `history_aktivitas` / `kelengkapan` / `akum_bahan`.

### 2. Blacklist Aktivitas (`POST / PATCH / DELETE /api/admin/excluded-activities`)
Berbeda dengan data Excel, tabel `excluded_activity` dikelola secara **inkremental (UPSERT / PATCH / DELETE)**:
- `POST`: Melakukan `upsert` per `kode_aktivitas` (`isActive: true`).
- `PATCH`: Mengubah status aktif/nonaktif (`isActive`) berdasarkan `id`.
- `DELETE`: Menghapus baris tertentu berdasarkan daftar `ids`.

### 3. Reset Tabel (`POST /api/admin/reset`)
Menghapus seluruh baris (`deleteMany()`) pada satu kategori pilihan (`mastersheet`, `sbt`, `lokasi`, `aktivitas`, `history_aktivitas`, `kelengkapan`, `akum_bahan`) tanpa mengubah struktur tabel.

---

## Tech Stack, API & Konfigurasi

- **Framework**: Next.js `16.3.1`, React `19.2.8`, Prisma `^6.4.0`, `recharts`, `xlsx`, `bcryptjs`
- **API Routes Utama**:
  - Admin: `/api/admin/upload`, `/api/admin/preview`, `/api/admin/reset`, `/api/admin/template`, `/api/admin/excluded-activities`
  - Dashboard: `/api/dashboard/locations`, `/api/dashboard/group-costs`, `/api/dashboard/activities`, `/api/dashboard/history-activities`, `/api/dashboard/kelengkapan`, `/api/dashboard/akum-bahan`, `/api/dashboard/trend`, `/api/dashboard/last-update`
  - Auth & Health: `/api/auth/logout`, `/api/db-check`

### Environment Variables (`.env`)
Lihat `apps/dashboard-wip/.env.example`:
- `DATABASE_URL`: Koneksi PostgreSQL untuk database WIP.
- `AUTH_SECRET` *(opsional)*: Secret token sesi admin lokal.
- `SSO_INTERNAL_URL`: Loopback ke Admin Pusat (`http://127.0.0.1:3005`).
- `STORAGE_PATH` *(opsional)*: Folder arsip file Excel (default `./storage`).
- `NEXT_PUBLIC_*_URL`: URL navigasi antar modul dashboard.

### Menjalankan Aplikasi
```bash
npx prisma generate --schema=apps/dashboard-wip/prisma/schema.prisma
npx prisma db push --schema=apps/dashboard-wip/prisma/schema.prisma
npm run dev:wip   # Port 3001
```
