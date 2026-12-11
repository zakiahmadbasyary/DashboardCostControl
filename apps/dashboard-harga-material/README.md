# Dashboard Harga Material (`apps/dashboard-harga-material`)

Pusat informasi **Master Data Logistik & Harga Material** untuk memantau harga satuan material, pupuk, obat tanaman, serta tren fluktuasi harga lintas periode pada kategori **Nanas** (PG 1). Berjalan pada **Port `3009`**.

---

## Tentang Sistem

`apps/dashboard-harga-material` menyajikan katalog material dan histori pergerakan harganya yang bersumber dari data SAP/logistik:
- **Kategori Modul**: Nanas (Mini sidebar & drawer kontekstual 6 modul Nanas).
- **Fitur Utama**:
  - Pencarian & filter daftar material berdasarkan kode, deskripsi, group material, plant, dan UoM (`/api/material/prd-data`).
  - Perbandingan dan histori perubahan harga material per periode tanggal `update`.
  - Panel Admin (`/admin`) untuk unggah Excel/CSV, preview database, dan reset seluruh data.

---

## Database & Daftar Tabel

Menggunakan **PostgreSQL** dengan **Prisma ORM** (`prisma/schema.prisma`, output client di `src/generated/client`). Terdapat **2 tabel**:

| No | Nama Tabel DB | Model Prisma | Relasi & Fungsi | Kolom Utama |
|----|---------------|--------------|-----------------|-------------|
| 1 | `mastersheet` | `MasterSheet` | Master identitas material unik (1:N ke `bahan_material`). | `material` (PK, VarChar 100), `abc_indicator`, `material_description` (Text), `base_unit_of_measure`, `group`, `created_at`, `updated_at` |
| 2 | `bahan_material` | `BahanMaterial` | Histori harga & atribut pembelian material per tanggal update. | `id` (BigInt PK), `material` (FK -> `mastersheet`, `onUpdate: Cascade`, `onDelete: Restrict`), `price` (Decimal 18,2), `currency` (default `IDR`), `price_unit` (Decimal 18,2), `material_group`, `plant`, `purchasing_group`, `last_change` (Date), `created_by`, `update` (Date periode harga), `nilai` (otomatis `price / price_unit` bila kosong) |

---

## Mekanisme Update Data (Hybrid: Upsert Master + Partial Replace per Bulan)

Pengelolaan data melalui `/admin` dan endpoint `POST /api/admin/upload` bekerja **langsung di memori** (*in-memory parsing*, tidak menulis file fisik ke disk) dengan batas maksimal **15 MB** (`.xlsx`, `.xls`, `.csv`):

1. **Tabel `mastersheet` — Mode UPSERT (Incremental)**:
   - Setiap kode `material` unik dari file Excel di-`upsert` ke `mastersheet`.
   - Jika kode `material` sudah ada, metadata (`material_description`, `group`, `base_unit_of_measure`, `abc_indicator`) akan **diperbarui**.
   - Jika kode `material` baru, baris master baru akan **ditambahkan** tanpa menghapus material lain yang tidak ada di file.
2. **Tabel `bahan_material` — Mode PARTIAL REPLACE per Bulan (`Year-Month`)**:
   - Sistem mengekstrak seluruh kombinasi **Tahun-Bulan** yang unik dari kolom `update` pada file Excel yang diupload.
   - Sebelum memasukkan data baru, sistem menjalankan `deleteMany` pada `bahan_material` **hanya untuk rentang bulan (`gte startOfMonth`, `lt endOfMonth`) yang ada di file upload tersebut**, lalu menyisipkan record baru secara batch per 1.000 baris (`createMany`).
   - **Hasilnya**: Mengupload ulang data bulan tertentu akan **mengganti** histori harga bulan tersebut (mencegah duplikasi), sementara **histori bulan-bulan lain tetap tersimpan**! *(Catatan: jika kolom `update` kosong pada file, baris akan ditambahkan/append tanpa menghapus data bulan sebelumnya).*

### Reset Data (`POST /api/admin/reset`)
Menghapus seluruh baris di tabel `bahan_material` terlebih dahulu (karena constraint `onDelete: Restrict`), lalu menghapus seluruh baris di `mastersheet` dalam satu transaksi Prisma.

---

## Tech Stack, API & Konfigurasi

- **Framework**: Next.js `16.3.1`, React `19.2.8`, Prisma `^6.4.0`, `xlsx`, `tsx`
- **API Routes**:
  - Admin: `/api/admin/upload`, `/api/admin/preview`, `/api/admin/reset`, `/api/admin/template`
  - Material: `/api/material/prd-data`
  - Auth & Health: `/api/auth/logout`, `/api/db-check`

### Environment Variables (`.env`)
Lihat `apps/dashboard-harga-material/.env.example`:
- `DATABASE_URL`: String koneksi PostgreSQL untuk database Harga Material.
- `NEXT_PUBLIC_*_URL`: URL navigasi portal & modul lain.

### Menjalankan Aplikasi
```bash
npx prisma generate --schema=apps/dashboard-harga-material/prisma/schema.prisma
npx prisma db push --schema=apps/dashboard-harga-material/prisma/schema.prisma
npm run dev:harga-material   # Port 3009
```
