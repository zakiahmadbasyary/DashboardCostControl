# Plantation Group 1 — Cost Control Multi-Dashboard Monorepo Platform

Repository ini menyimpan seluruh ekosistem aplikasi platform **Cost Control Portal** (Portal Utama, Admin Pusat, Modul Dashboard Aktif, serta Modul Dalam Tahap Pembuatan) dalam arsitektur **Turborepo Monorepo**.

Portal ini dirancang dengan struktur navigasi **2 tahap** yang mencakup **5 Kategori Komoditas & Biaya** dengan total **19 Modul Dashboard**:
- **Nanas (6 Modul)**: `WIP`, `HPP`, `Harga Material`, `Evaluasi Weed Control`, `Evaluasi Irigasi` *(pembuatan)*, `Evaluasi Sulam`.
- **Pepaya (3 Modul)**: `WIP`, `HPP`, `Evaluasi Sulam` *(seluruhnya tahap pembuatan)*.
- **OtherCrop (3 Modul)**: `WIP`, `HPP`, `Evaluasi Sulam` *(seluruhnya tahap pembuatan)*.
- **Bibit (4 Modul)**: `WIP Sucker`, `HPP Sucker`, `WIP Storing`, `HPP Storing` *(seluruhnya tahap pembuatan)*.
- **Overhead (3 Modul)**: `CAPEX`, `OPEX`, `PolPG1` *(pembuatan)*.

---

## Struktur Workspace & Port Mapping

| No | Aplikasi / Paket | Folder Workspace | Kategori | Status | Port Dev | Perintah Shortcut | Dokumentasi Detail |
|----|------------------|------------------|----------|--------|----------|-------------------|--------------------|
| 1 | **Portal Utama** | `apps/portal` | Portal | Aktif | `3000` | `npm run dev:portal` | [apps/portal/README.md](apps/portal/README.md) |
| 2 | **Admin Pusat** | `apps/admin` | Administrasi & SSO | Aktif | `3005` | `npm run dev:admin` | [apps/admin/README.md](apps/admin/README.md) |
| 3 | **Dashboard WIP** | `apps/dashboard-wip` | Nanas | Aktif | `3001` | `npm run dev:wip` | [apps/dashboard-wip/README.md](apps/dashboard-wip/README.md) |
| 4 | **Dashboard HPP** | `apps/dashboard-hpp` | Nanas | Aktif | `3002` | `npm run dev:hpp` | [apps/dashboard-hpp/README.md](apps/dashboard-hpp/README.md) |
| 5 | **Dashboard CAPEX** | `apps/dashboard-capex` | Overhead | Aktif | `3003` | `npm run dev:capex` | [apps/dashboard-capex/README.md](apps/dashboard-capex/README.md) |
| 6 | **Dashboard OPEX** | `apps/dashboard-opex` | Overhead | Aktif | `3004` | `npm run dev:opex` | [apps/dashboard-opex/README.md](apps/dashboard-opex/README.md) |
| 7 | **Dashboard Irigasi** | `apps/dashboard-irigasi` | Nanas | Pembuatan | `3006` | `npm run dev:irigasi` | [apps/dashboard-irigasi/README.md](apps/dashboard-irigasi/README.md) |
| 8 | **Dashboard Sulam** | `apps/dashboard-sulam` | Nanas | Aktif | `3007` | `npm run dev:sulam` | [apps/dashboard-sulam/README.md](apps/dashboard-sulam/README.md) |
| 9 | **Dashboard Weed Control** | `apps/dashboard-weed-control` | Nanas | Aktif | `3008` | `npm run dev:weed-control` | [apps/dashboard-weed-control/README.md](apps/dashboard-weed-control/README.md) |
| 10 | **Dashboard Harga Material** | `apps/dashboard-harga-material` | Nanas | Aktif | `3009` | `npm run dev:harga-material` | [apps/dashboard-harga-material/README.md](apps/dashboard-harga-material/README.md) |
| 11 | **Dashboard PolPG1** | `apps/dashboard-poll-pg1` | Overhead | Pembuatan | `3010` | `npm run dev:poll-pg1` | [apps/dashboard-poll-pg1/README.md](apps/dashboard-poll-pg1/README.md) |
| 12 | **Shared UI** | `packages/shared-ui` | Package Bersama | Aktif | - | - | [packages/shared-ui/README.md](packages/shared-ui/README.md) |

---

## Ringkasan Arsitektur Database & Mekanisme Update Data

Seluruh modul aktif menggunakan **PostgreSQL** dengan **Prisma ORM** secara terpisah per aplikasi (*database-per-service* atau *schema-per-service*). Pola pembaruan data (*Excel upload* maupun CRUD admin) berbeda-beda di tiap modul:

| Aplikasi | Jumlah Tabel | Pola Update Data saat Upload Excel / Perubahan Data |
|----------|--------------|----------------------------------------------------|
| `apps/portal` | 0 *(Stateless)* | Tidak memiliki database; konfigurasi URL dibaca dari `ENV` & `@dashboard/shared-ui`. |
| `apps/admin` | 6 tabel | **CRUD & Token SSO**: `UserDashboardAccess` menggunakan *replace* per user saat edit akses; `AdminActivityLog` mendukung reset penuh oleh `SUPER_ADMIN`. |
| `apps/dashboard-wip` | 8 tabel | **Full Replace** (`deleteMany` + `createMany`) untuk 7 tabel data Excel; **Upsert/Patch/Delete** untuk tabel `excluded_activity`. Arsip upload disimpan dengan rotasi max 3 file. |
| `apps/dashboard-hpp` | 4 tabel | **Hybrid (Skema B)**: **Upsert** untuk `mastersheet` & `budget`; **Partial Replace per `(periode, tahun)`** untuk `lokasiHPP`; **Partial Replace per `id_master`** untuk `aktivitasHPP`. |
| `apps/dashboard-harga-material` | 2 tabel | **Hybrid**: **Upsert** untuk `mastersheet`; **Partial Replace per Bulan** (`update` Year-Month) untuk `bahan_material`. |
| `apps/dashboard-weed-control` | 5 tabel | **Chunked Upload**: **Upsert** `mastersheet` + **Full Replace** `cost_umur` (dengan guard FK); **Full Replace** untuk `data_timeline` + `data_material` serta `data_aktivitas`. |
| `apps/dashboard-sulam` | 3 tabel | **Atomic Full Replace All**: Setiap upload menghapus dan membangun ulang seluruh isi `sulam`, `summary_sulam`, dan `data_mandor` dalam satu transaksi. |
| `apps/dashboard-capex` | 9 tabel | **Hybrid + Auto-Reconciliation**: **Full Replace** untuk tabel transaksi (`created`, `po`, `budget`); **Upsert** untuk master (`purchasing`, `kategori`, `user_approver`, `cost_center`); ditambah rekonsiliasi otomatis ke tabel `total` (melindungi baris `Sudah Close` manual). |
| `apps/dashboard-opex` | 5 tabel | **Chunked / Direct Full Replace + Rebuild Summary**: **Full Replace** `data_actual` / `data_budget`, **Upsert** master `costcenter` & `ce2`, **Rebuild** `summary`, serta **Update (`PATCH`)** kolom `isview` untuk visibilitas. |
| `apps/dashboard-irigasi` | 0 *(Placeholder)* | Belum memiliki database (tahap pembuatan). |
| `apps/dashboard-poll-pg1` | 0 *(Placeholder)* | Belum memiliki database (tahap pembuatan). |

---

## Memulai Pengembangan

### 1. Install Dependencies
```bash
npm install
```

### 2. Menjalankan Seluruh Aplikasi Secara Simultan (Dev Mode)
```bash
npm run dev
```
*(Perintah ini menjalankan Turborepo dev server dengan concurrency 20 untuk seluruh workspace).*

### 3. Menjalankan Modul Tertentu
```bash
npm run dev:portal
npm run dev:admin
npm run dev:wip
npm run dev:hpp
npm run dev:capex
npm run dev:opex
npm run dev:irigasi
npm run dev:sulam
npm run dev:weed-control
npm run dev:harga-material
npm run dev:poll-pg1
```

### 4. Build Production
```bash
npm run build
# atau filter satu aplikasi saja:
npx turbo build --filter=dashboard-wip
```

---

## Arsitektur Navigasi, SSO & Shared UI

- **`packages/shared-ui`**: Menyediakan `getDashboardNavConfig()` (pusat URL & metadata modul) dan `UnderConstructionView` untuk modul dalam tahap pembuatan.
- **Navigasi Kontekstual**: Setiap dashboard aktif memiliki header/mini-sidebar kontekstual yang hanya menampilkan modul dalam kategorinya (**Nanas** 6 modul, **Overhead** 3 modul) serta tautan langsung ke **Portal Utama** (`:3000`) dan **Admin Pusat** (`:3005`).
- **Single Sign-On (SSO)**: Pengelolaan akun, hak akses per modul, dan log aktivitas dipusatkan di `apps/admin`, yang menerbitkan token SSO satu kali pakai (TTL 60 detik) ke `/admin` masing-masing dashboard.

---
*© 2026 Great Giant Foods — Enterprise Cost Control Platform PG 1.*
