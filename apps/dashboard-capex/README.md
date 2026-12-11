# Dashboard CAPEX (`apps/dashboard-capex`)

Sistem monitoring, pelacakan status pengajuan, persetujuan (*approval*), realisasi PR/PO, dan rekonsiliasi anggaran belanja modal (**CAPEX — Capital Expenditure**) pada kategori **Overhead**, berjalan pada **Port `3003`**.

---

## Tentang Sistem

`apps/dashboard-capex` mengintegrasikan data pengajuan (`Created`), anggaran (`Budget`), dan Purchase Requisition/Order (`PO`) menjadi satu ringkasan status terpadu pada tabel rekonsiliasi `Total`:
- **Kategori Modul**: Overhead (Mini sidebar & drawer kontekstual 3 modul Overhead).
- **Sub-Menu Halaman Utama**:
  1. **Data CAPEX (`/api/capex/list`, `/api/capex/filters`)**: Ringkasan anggaran, realisasi status (`Belum Created`, `Sudah Created`, `Final Approve`, `Sudah PO`, `Sudah Close`), filter komoditi/tahun/cost center/status.
  2. **Pending Approver (`/api/capex/approvers`)**: Pelacakan daftar approver dan jumlah pengajuan yang masih tertahan (`date_approve IS NULL`).
- **Panel Admin (`/admin`)**:
  - **Upload Data Excel** (`/admin/upload`): Impor 7 kategori tabel + rekonsiliasi otomatis.
  - **Preview & Edit Data** (`/admin/preview`): Tambah/edit master (`Kategori`, `Purchasing`, `User Approver`, `Cost Center`) serta edit data `Budget` dengan sinkronisasi rekonsiliasi langsung.
  - **Manajemen Status Close** (`/api/admin/status` & `/admin/status`): Penutupan manual (`Sudah Close`) dan pembukaan kembali (`reopen`) atas item CAPEX yang memenuhi syarat.
- **Indikator Terakhir Update**: Membaca prioritas `total.updatedAt` -> `upload_log (category='created')` -> `created.reqDate` (`GET /api/capex/last-update`).

---

## Database & Daftar Tabel

Menggunakan **PostgreSQL** dengan **Prisma ORM** (`prisma/schema.prisma`, output client di `src/generated/client`). Terdapat **9 tabel** dan **2 enum** (`budget_status`: `in process` | `approved`, `status_capex`: `Belum Created` | `Sudah Created` | `Final Approve` | `Sudah PO` | `Sudah Close`):

| Kelompok | Nama Tabel DB | Model Prisma | Deskripsi & Kolom Utama |
|----------|---------------|--------------|-------------------------|
| **Master** | `purchasing` | `Purchasing` | Master Purchasing Group (`pgr` PK, `description`, `telephone`, `fax_number`). |
| **Master** | `kategori` | `Kategori` | Master pemetaan CAPEX No (`capex_no` PK, `description`, `cost_center`, `kategori`, `komoditi`). |
| **Master** | `cost_center` | `CostCenter` | Kamus Cost Center (`kode_cost_center` PK, `keterangan`). |
| **Master** | `user_approver` | `UserApprover` | Master approver (`kode_approver` PK, `nama`; jumlah pending dihitung via query `created WHERE date_approve IS NULL`). |
| **Transaksi** | `po` | `Po` | Data PR/PO (`nomor_pr` PK, `keterangan`, `quantity`, `unit_of_measure`, `valuation_price`, `total`, `request_date`, `pgr`, `no_po`). |
| **Transaksi** | `budget` | `Budget` | Baris anggaran CAPEX (`id_budget` BigInt PK, `id_total` FK soft, `io`, `mo`, `wbs`, `description`, `cost_center`, `quantity`, `amount`, `group_capex`, `capex_no` [nullable], `kategori`, `komoditi`). |
| **Transaksi** | `created` | `Created` | Baris pengajuan & urutan approval (`id_created` BigInt PK, `byte`, `id_total` FK soft, `capex_no`, `type` [WBS/MO/IO], `requestor`, `req_date`, `budget_type`, `io`, `mo`, `wbs`, `cost_center`, `quantity`, `amount`, `description`, `kode_approver`, `nama` [audit historis], `date_approve`, `no_pr`, `order_no`, `notes`, `budget_status`). |
| **Rekonsiliasi** | `total` | `Total` | Tabel fisik gabungan hasil `runCapexReconciliation` (`id_total` BigInt PK, `nomor_pr` unique, `capex_no`, `description`, `budget_type`, `budget_status`, `req_date`, `quantity`, `amount`, `cost_center`, `io`, `mo`, `wbs`, `status_capex`, `tahun`, `komoditi`, `is_manually_closed`, `closed_at`, `closed_by`). |
| **Audit** | `upload_log` | `UploadLog` | Riwayat log aktivitas upload Excel (`id` BigInt PK, `category`, `file_name`, `row_count`, `uploaded_at`). |

---

## Mekanisme Update Data (Replace Transaksi + Upsert Master + Rekonsiliasi Otomatis)

### 1. Upload Excel (`POST /api/admin/upload`)
Menerima file `.xlsx`, `.xls`, atau `.csv` maksimal **25 MB** secara *in-memory* (tidak disimpan ke disk), dan mencatat riwayat ke `upload_log`:

- **Kategori Transaksional — Mode FULL REPLACE (`deleteMany` + `createMany`)**:
  - **`created`**: Otomatis melengkapi/upsert `user_approver`, `cost_center`, dan `kategori` yang belum ada, lalu **menghapus seluruh isi `created`** (`deleteMany`) dan mengisi data baru per 1.000 baris. Memicu rekonsiliasi otomatis.
  - **`po`**: Otomatis melengkapi `purchasing` (`pgr`) yang belum ada; jika `nomor_pr` duplikat di Excel, kemunculan pertama yang diambil. Meng-unlink `total.nomor_pr = null` sementara, **menghapus seluruh isi `po`**, lalu mengisi data baru. Memicu rekonsiliasi otomatis.
  - **`budget`**: Otomatis melengkapi `cost_center` dan `kategori` yang belum ada, lalu **menghapus seluruh isi `budget`** dan mengisi data baru. Memicu rekonsiliasi otomatis.
- **Kategori Master — Mode UPSERT (Insert / Update tanpa hapus data lama)**:
  - **`purchasing`**, **`kategori`**, **`approver` (`user_approver`)**, dan **`cost_center`**: Menggunakan **`upsert`** berdasarkan primary key masing-masing (`pgr`, `capex_no`, `kode_approver`, `kode_cost_center`) sehingga record lama tetap aman dan metadata diperbarui.

### 2. Rekonsiliasi Otomatis (`src/lib/reconciliation.ts` — `runCapexReconciliation`)
Setiap kali `created`, `po`, atau `budget` diunggah/direset atau `budget`/`kategori` diedit, sistem menjalankan rekonsiliasi ke tabel `total`:
- **Proteksi Penutupan Manual**: Baris pada `total` dengan `is_manually_closed = true` (**`Sudah Close`**) **TIDAK dihapus atau ditimpa** statusnya (hanya me-link `id_total` dan mem-backfill kolom kosong seperti `nomor_pr`/`io`/`mo`/`wbs`/`cost_center`).
- **Pencocokan Lintas Tabel**: Mencocokkan `Budget <-> Created` lewat `capex_no` serta fallback prioritas **`WBS -> MO -> IO`**, lalu menyatukannya ke `total` (item dengan `amount <= 0` dilewati).
- **Penentuan `status_capex`**:
  1. `Sudah Close` (`is_manually_closed = true`)
  2. `Sudah PO` (`nomor_pr` ada di `po` dan `po.no_po` terisi)
  3. `Final Approve` (`budget_status = 'approved'`)
  4. `Sudah Created` (`capex_no` terisi / `budget_status = 'in process'`)
  5. `Belum Created` (belum ada `capex_no` & `budget_status`)

### 3. Tambah, Edit, Close/Reopen & Reset
- **Tambah & Edit di Preview (`/api/admin/preview`)**:
  - `POST`: Tambah manual record master (`kategori`, `purchasing`, `user_approver`, `cost_center`).
  - `PUT`: Edit baris `budget` (otomatis memicu `runCapexReconciliation`) dan edit `kategori` (dikunci bila `kategori` & `komoditi` sudah lengkap).
- **Close / Reopen Manual (`/api/admin/status`, `PATCH`)**:
  - `action: "close"`: Menandai `Sudah Close` (`is_manually_closed = true`) hanya untuk item yang memenuhi syarat (`Sudah PO`, atau tipe `WBS`/`MO` dengan status `Final Approve`).
  - `action: "reopen"`: Mengembalikan item `Sudah Close` ke status operasional alaminya.
- **Reset Tabel (`POST /api/admin/reset`)**: Mengosongkan tabel per kategori (`created`, `po`, `budget`, `purchasing`, `kategori`, `user_approver`, `cost_center`) beserta unlink FK aman, dan menjalankan rekonsiliasi ulang bila yang direset adalah tabel transaksional.

---

## Tech Stack, API & Konfigurasi

- **Framework**: Next.js `16.3.1`, React `19.2.8`, Prisma `^6.19.3`, `xlsx`, `dotenv`
- **API Routes**:
  - Admin: `/api/admin/upload`, `/api/admin/preview`, `/api/admin/reset`, `/api/admin/status`, `/api/admin/template`
  - CAPEX: `/api/capex/list`, `/api/capex/filters`, `/api/capex/approvers`, `/api/capex/last-update`
  - Auth: `/api/auth/logout`

### Environment Variables (`.env`)
Lihat `apps/dashboard-capex/.env.example`:
- `DATABASE_URL`: String koneksi PostgreSQL untuk database CAPEX.
- `NEXT_PUBLIC_*_URL`: URL navigasi portal & modul lain.

### Menjalankan Aplikasi
```bash
npx prisma generate --schema=apps/dashboard-capex/prisma/schema.prisma
npx prisma db push --schema=apps/dashboard-capex/prisma/schema.prisma
npm run dev:capex   # Port 3003
```
