# Dashboard Evaluasi Irigasi (`apps/dashboard-irigasi`)

Aplikasi modul **Evaluasi Irigasi** untuk pengawasan biaya operasional pengairan, pompa, dan infrastruktur irigasi pada kategori **Nanas** (Plantation Group 1), berjalan pada **Port `3006`**.

---

## Tentang Sistem

Saat ini `apps/dashboard-irigasi` masih berstatus **Tahap Pembuatan (*Under Construction*)**. Halaman utama (`src/app/page.tsx`) merender komponen `UnderConstructionView` dari paket `@dashboard/shared-ui` yang memberikan informasi status pengembangan kepada pengguna beserta tombol navigasi kembali ke **Portal Utama** (`:3000`), **Admin Pusat** (`:3005`), atau langsung ke **Dashboard WIP** (`:3001`).

---

## Database

Aplikasi ini **belum memiliki database maupun skema Prisma** (`prisma/schema.prisma` belum dibuat). Belum ada tabel atau penyimpanan data di modul ini.

---

## Mekanisme Update & Pengelolaan Data

- Karena masih dalam tahap placeholder/pembuatan, **belum ada fitur upload Excel, insert, update, replace, maupun reset data**.
- Ketika modul ini mulai dikembangkan penuh, arsitekturnya direncanakan mengikuti standar modul aktif lainnya (Next.js App Router + PostgreSQL + Prisma ORM + integrasi SSO Admin Pusat).

---

## Tech Stack & Konfigurasi

- **Framework**: Next.js `16.3.1`, React `19.2.8`, Tailwind CSS `v4`, `lucide-react`
- **Paket Internal**: `@dashboard/shared-ui` (`UnderConstructionView`)
- **Environment Variables**: Lihat `apps/dashboard-irigasi/.env.example` (hanya berisi URL navigasi `NEXT_PUBLIC_*_URL`).

### Menjalankan Aplikasi
```bash
# Dari root monorepo
npm run dev:irigasi

# Atau di folder apps/dashboard-irigasi
npm run dev      # Port 3006
npm run build
npm run start
```
