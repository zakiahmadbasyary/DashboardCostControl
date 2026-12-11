# Dashboard PolPG1 / Pool PG 1 (`apps/dashboard-poll-pg1`)

Aplikasi modul **PolPG1 (Biaya Operasional Kegiatan General / Pool Armada & Transportasi PG 1)** pada kategori **Overhead**, berjalan pada **Port `3010`**.

---

## Tentang Sistem

Saat ini `apps/dashboard-poll-pg1` masih berstatus **Tahap Pembuatan (*Under Construction*)**. Halaman utama (`src/app/page.tsx`) merender komponen `UnderConstructionView` dari paket `@dashboard/shared-ui` untuk menginformasikan bahwa modul sedang dalam pengembangan serta menyediakan navigasi cepat ke **Portal Utama** (`:3000`), **Admin Pusat** (`:3005`), dan **Dashboard WIP** (`:3001`).

---

## Database

Aplikasi ini **belum memiliki database maupun skema Prisma** (`prisma/schema.prisma` belum dibuat). Belum ada tabel atau penyimpanan data di modul ini.

---

## Mekanisme Update & Pengelolaan Data

- Karena masih dalam tahap placeholder/pembuatan, **belum ada fitur upload Excel, insert, update, replace, maupun reset data**.
- Pengembangan penuh ke depan akan mengikuti pola standar modul aktif lain (Next.js App Router + PostgreSQL + Prisma ORM + integrasi SSO Admin Pusat).

---

## Tech Stack & Konfigurasi

- **Framework**: Next.js `16.3.1`, React `19.2.8`, Tailwind CSS `v4`, `lucide-react`
- **Paket Internal**: `@dashboard/shared-ui` (`UnderConstructionView`)
- **Environment Variables**: Lihat `apps/dashboard-poll-pg1/.env.example` (hanya berisi URL navigasi `NEXT_PUBLIC_*_URL`).

### Menjalankan Aplikasi
```bash
# Dari root monorepo
npm run dev:poll-pg1

# Atau di folder apps/dashboard-poll-pg1
npm run dev      # Port 3010
npm run build
npm run start
```
