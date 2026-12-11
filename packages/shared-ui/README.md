# Shared UI (`@dashboard/shared-ui`)

Paket internal monorepo yang menyediakan konfigurasi navigasi terpusat dan komponen antarmuka bersama untuk seluruh aplikasi di ekosistem **Cost Control Platform**.

---

## Tentang Paket Ini

`packages/shared-ui` digunakan oleh `apps/portal`, `apps/admin`, dan seluruh `apps/dashboard-*` agar tautan antar-aplikasi, metadata dashboard, serta tampilan modul yang masih dalam tahap pembuatan tetap konsisten di mode development maupun production (VPS).

---

## Database

Paket ini **tidak memiliki database** (pure TypeScript / React library package).

---

## Isi & Komponen Utama

| File | Ekspor Utama | Fungsi |
|------|--------------|--------|
| `src/config.ts` | `getDashboardNavConfig()`, `DashboardNavConfig`, `DashboardNavItem` | Membaca environment variables (`NEXT_PUBLIC_*_URL`) dengan fallback ke port lokal (`3000`–`3010`), menyediakan daftar `navItems`, `portalUrl`, `mainEstatePortalUrl`, `adminUrl`, dan URL per modul. |
| `src/UnderConstructionView.tsx` | `UnderConstructionView` | Halaman placeholder lengkap dengan header, menu navigasi, status *"Dalam Tahap Perbaikan & Pembuatan"*, serta tombol kembali ke Portal Utama dan Dashboard WIP. Dipakai oleh `dashboard-irigasi` dan `dashboard-poll-pg1`. |
| `src/PublicNavbar.tsx` | `PublicNavbar` | Komponen header navigasi publik opsional dengan dukungan logo GGF, link Portal Utama, link Admin Pusat, dan drawer responsif mobile. |
| `src/index.ts` | Re-export modul di atas | Entry point paket `@dashboard/shared-ui`. |

---

## Mekanisme Update Konfigurasi

Perubahan URL domain atau port antar-modul tidak dilakukan melalui database, melainkan melalui **Environment Variables** pada masing-masing aplikasi yang mengonsumsi `getDashboardNavConfig()` (diperlukan restart / rebuild aplikasi Next.js agar variabel `NEXT_PUBLIC_*` terbaca di sisi klien).
