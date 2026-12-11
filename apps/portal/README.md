# Portal Utama (`apps/portal`)

Halaman gerbang utama (**Landing Page**) untuk seluruh platform **Cost Control Dashboard** Great Giant Foods (Plantation Group 1), berjalan pada **Port `3000`**.

---

## Tentang Sistem

`apps/portal` adalah aplikasi Next.js App Router yang menyediakan titik masuk terpusat bagi pengguna publik maupun admin untuk memilih sistem dashboard yang ingin dibuka melalui alur **2 tahap**:
1. **Tahap 1 — Pemilihan Kategori Komoditas & Biaya (5 Kategori)**:
   - **Nanas** (*Perkebunan Nanas PG 1* — 6 modul, 5 aktif)
   - **Pepaya** (*Perkebunan Pepaya PG 1* — 3 modul, tahap pembuatan)
   - **OtherCrop** (*Aneka Tanaman & Hortikultura* — 3 modul, tahap pembuatan)
   - **Bibit** (*Divisi Nursery & Storing Bibit* — 4 modul, tahap pembuatan)
   - **Overhead** (*Biaya Umum & Fasilitas* — 3 modul, 2 aktif)
2. **Tahap 2 — Daftar Modul per Kategori (Total 19 Modul)**:
   - Menampilkan kartu modul lengkap beserta status (`Aktif` dengan tombol menuju URL dashboard, atau `Tahap Pembuatan` dengan tombol nonaktif), tombol kembali ke daftar kategori, dan *quick switcher* antar kategori.
   - Selalu menyertakan banner tautan menuju **Admin Pusat** (`:3005`) dan tautan ke **Portal Utama Estate PG 1** (`NEXT_PUBLIC_MAIN_ESTATE_PORTAL_URL`).

---

## Database

Aplikasi ini **tidak menggunakan database** (*stateless* — tanpa Prisma maupun PostgreSQL). Tidak ada tabel atau penyimpanan data transaksional di `apps/portal`.

---

## Mekanisme Update & Pengelolaan Data

- Karena bersifat *stateless*, `apps/portal` tidak memiliki fitur upload Excel, insert, update, ataupun replace data ke database.
- Pembaruan daftar modul, deskripsi, atau status aktif/pembuatan dilakukan secara statis pada `src/app/page.tsx`, sedangkan pembaruan URL tujuan masing-masing aplikasi diatur melalui environment variables (`NEXT_PUBLIC_*_URL`) yang dibaca oleh `getDashboardNavConfig()` dari `@dashboard/shared-ui`.

---

## Tech Stack & Konfigurasi

- **Framework**: Next.js `16.3.1`, React `19.2.8`, Tailwind CSS `v4`, `lucide-react`
- **Paket Internal**: `@dashboard/shared-ui`

### Environment Variables (`.env`)
Lihat `apps/portal/.env.example`:
- `NEXT_PUBLIC_PORTAL_URL` (default: `http://localhost:3000`)
- `NEXT_PUBLIC_ADMIN_URL` (default: `http://localhost:3005`)
- `NEXT_PUBLIC_MAIN_ESTATE_PORTAL_URL` (default: `https://estatepg1.online/`)
- `NEXT_PUBLIC_WIP_ACC_URL`, `NEXT_PUBLIC_HPP_URL`, `NEXT_PUBLIC_CAPEX_URL`, `NEXT_PUBLIC_OPEX_URL`, `NEXT_PUBLIC_IRIGASI_URL`, `NEXT_PUBLIC_SULAM_URL`, `NEXT_PUBLIC_WEED_CONTROL_URL`, `NEXT_PUBLIC_HARGA_MATERIAL_URL`, `NEXT_PUBLIC_POLL_PG1_URL`

### Menjalankan Aplikasi
```bash
# Dari root monorepo
npm run dev:portal

# Atau langsung di folder apps/portal
npm run dev      # Port 3000
npm run build
npm run start
```
