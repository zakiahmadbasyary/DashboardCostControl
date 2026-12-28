# Dashboard Bibit Nursery (`apps/dashboard-nursery`)

Aplikasi modul **Bibit Nursery** untuk menghitung biaya WIP dan HPP penanaman bibit nursery untuk perbanyakan kembali menjadi stok bibit pada kategori **Bibit**, berjalan pada **Port `3011`**.

---

## Tentang Sistem

Saat ini `apps/dashboard-nursery` berada pada **Tahap Pembuatan (*Under Construction*)** dengan kerangka jalur publik, panel admin, serta keamanan Single Sign-On (SSO) terpusat yang sudah aktif:
- **Halaman Publik (`/`)**: Merender komponen `UnderConstructionView` dari `@dashboard/shared-ui`.
- **Panel Admin (`/admin`)**: Merender halaman placeholder Tahap Pembuatan lengkap dengan `AdminSidebar` yang terproteksi middleware SSO.

---

## Keamanan & Integrasi SSO

Semua rute `/admin/:path*` dan `/api/admin/:path*` diproteksi oleh `src/middleware.ts`:
1. **One-Time SSO Token Exchange**: Menukar parameter `?sso=` melalui `POST /api/auth/sso/exchange` di Admin Pusat dengan `dashboardCode: "bibit_nursery"`, lalu menyimpan cookie `admin_session` (`HttpOnly`, `SameSite=Lax`).
2. **Validasi Sesi & Pencabutan Real-time**: Mengecek status sesi dan daftar `allowedDashboards` ke Admin Pusat (`/api/auth/verify`).
3. **Kontrol Akses (`403`)**: Hanya `SUPER_ADMIN` atau `ADMIN` dengan hak akses `"bibit_nursery"` (atau `"all"`) yang dapat mengakses panel admin; jika tidak, diarahkan ke `/403`.

---

## Database

Aplikasi ini **belum memiliki database maupun skema Prisma** (`prisma/schema.prisma` belum dibuat). Penyimpanan data WIP & HPP Nursery akan ditambahkan pada tahap pengembangan berikutnya.

---

## Tech Stack & Konfigurasi

- **Framework**: Next.js `16.3.1`, React `19.2.8`, Tailwind CSS `v4`, `lucide-react`
- **Paket Internal**: `@dashboard/shared-ui` (`UnderConstructionView`, `getDashboardNavConfig`)
- **Environment Variables**: Lihat `apps/dashboard-nursery/.env.example`.

### Menjalankan Aplikasi
```bash
# Dari root monorepo
npm run dev:nursery

# Atau di folder apps/dashboard-nursery
npm run dev      # Port 3011
npm run build
npm run start
```
