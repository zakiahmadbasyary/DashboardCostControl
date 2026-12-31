# Dashboard Bibit Storing (`apps/dashboard-nursery`)

Aplikasi modul **Bibit Storing** untuk menghitung biaya WIP dan HPP penanaman bibit storing untuk perbanyakan kembali menjadi stok bibit pada kategori **Bibit**, berjalan pada **Port `3011`**.

---

## Tentang Sistem

Saat ini `apps/dashboard-nursery` aktif dengan halaman publik (WIP Storing & HPP Storing), panel admin (Upload, Preview, Blacklist), serta keamanan Single Sign-On (SSO) terpusat:
- **Halaman Publik (`/`)**: Menampilkan dashboard interaktif **WIP Storing** dan **HPP Storing** dengan tab navigasi atas.
- **Panel Admin (`/admin`)**: Menyediakan menu Upload Excel (7 berkas WIP & 4 berkas HPP), Preview Data, dan Blacklist Aktivitas lengkap dengan `AdminSidebar` yang terproteksi middleware SSO.

---

## Keamanan & Integrasi SSO

Semua rute `/admin/:path*` dan `/api/admin/:path*` diproteksi oleh `src/middleware.ts`:
1. **One-Time SSO Token Exchange**: Menukar parameter `?sso=` melalui `POST /api/auth/sso/exchange` di Admin Pusat dengan `dashboardCode: "bibit_nursery"`, lalu menyimpan cookie `admin_session` (`HttpOnly`, `SameSite=Lax`).
2. **Validasi Sesi & Pencabutan Real-time**: Mengecek status sesi dan daftar `allowedDashboards` ke Admin Pusat (`/api/auth/verify`).
3. **Kontrol Akses (`403`)**: Hanya `SUPER_ADMIN` atau `ADMIN` dengan hak akses `"bibit_nursery"` (atau `"all"`) yang dapat mengakses panel admin; jika tidak, diarahkan ke `/403`.

---

## Database

Aplikasi ini menggunakan **PostgreSQL** + **Prisma ORM** dalam 1 database (`costcontrol_nursery`) dengan **Opsi A** (pemisahan prefix tabel `wip_*` dan `hpp_*` di schema `public`, client digenerate ke `src/generated/client`).

### Kelompok Tabel WIP (`wip_*` — 8 Tabel)
- `wip_mastersheet` (`WipMasterSheet`) — Master lokasi aktif WIP, wilayah, luas, kode/jenis/kelas bibit (`PK: lokasi`).
- `wip_sbt` (`WipSbt`) — Master standar biaya tanam / SBT (`PK: kode_sbt`).
- `wip_lokasi` (`WipLokasi`) — Rincian biaya lokasi per umur & group cost, berelasi ke `wip_mastersheet` dan `wip_sbt`.
- `wip_aktivitas` (`WipAktivitas`) — Rekap aktivitas & biaya per lokasi, berelasi ke `wip_mastersheet`.
- `wip_history_aktivitas` (`WipHistoryAktivitas`) — Riwayat transaksi aktivitas harian (`PK: row_labels`).
- `wip_kelengkapan` (`WipKelengkapan`) — Detail bahan/resource aktivitas per `row_labels`.
- `wip_akum_bahan` (`WipAkumBahan`) — Akumulasi pemakaian material per lokasi, berelasi ke `wip_mastersheet`.
- `wip_excluded_activity` (`WipExcludedActivity`) — Daftar kode aktivitas yang dikecualikan dari kalkulasi WIP.

### Kelompok Tabel HPP (`hpp_*` — 4 Tabel)
- `hpp_mastersheet` (`HppMasterSheet`) — Master lokasi per siklus/batch HPP (`PK: id_master`).
- `hpp_budget` (`HppBudget`) — Master anggaran per group, status, dan periode (`PK: id_budget`).
- `hpp_lokasi` (`HppLokasi`) — Rincian biaya & kuantitas HPP per lokasi/periode, berelasi ke `hpp_mastersheet` dan `hpp_budget`.
- `hpp_aktivitas` (`HppAktivitas`) — Rincian aktivitas & biaya produksi HPP per lokasi, berelasi ke `hpp_mastersheet`.

---

## Tech Stack & Konfigurasi

- **Framework**: Next.js `16.3.1`, React `19.2.8`, Tailwind CSS `v4`, `lucide-react`
- **Database & ORM**: PostgreSQL + Prisma ORM (`@prisma/client`, `prisma/schema.prisma`)
- **Paket Internal**: `@dashboard/shared-ui` (`getDashboardNavConfig`)
- **Environment Variables**: Lihat `apps/dashboard-nursery/.env.example`.

### Menjalankan Aplikasi
```bash
# Generate Prisma Client & sinkronkan schema ke PostgreSQL
cd "apps/dashboard-nursery"
npm run db:generate
npm run db:push

# Dari root monorepo
npm run dev:nursery

# Atau di folder apps/dashboard-nursery
npm run dev      # Port 3011
npm run build
npm run start
```
