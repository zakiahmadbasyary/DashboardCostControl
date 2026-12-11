# Admin Pusat & Single Sign-On (`apps/admin`)

Pusat administrasi, autentikasi terpadu (**Single Sign-On / SSO**), manajemen pengguna, pengendalian hak akses modul dashboard, serta audit trail aktivitas sistem untuk seluruh ekosistem **Cost Control Platform**, berjalan pada **Port `3005`**.

---

## Tentang Sistem

`apps/admin` bertindak sebagai gerbang tunggal (*Central Governance*) sebelum admin masuk ke panel administrasi masing-masing modul dashboard:
- **Autentikasi Terpusat**: Login menggunakan `username` / `email` dan `password` (bcrypt) dengan cookie sesi HTTP-only (`admin_session`).
- **Tab 1 — Dashboard Saya**: Menampilkan 5 kategori (19 modul) sesuai hak akses user (`SUPER_ADMIN` melihat semua modul; `ADMIN` hanya dapat meluncurkan modul yang diizinkan).
- **Tab 2 — Manajemen User** (*khusus `SUPER_ADMIN`*): Tambah, edit, nonaktifkan user, atur role (`SUPER_ADMIN` / `ADMIN`), dan tetapkan izin akses per modul (dikelompokkan dalam 5 kategori dengan fitur *Pilih Semua*).
- **Tab 3 — Audit Log**: Memantau riwayat login, manajemen user, pembuatan token SSO, penukaran token SSO, dan reset log.
- **SSO Handoff**: Saat admin membuka modul dari Admin Pusat, sistem menerbitkan *one-time token* (berlaku 60 detik) agar modul tujuan dapat memverifikasi identitas admin secara aman via server-to-server (`POST /api/auth/sso/exchange`).

---

## Database & Daftar Tabel

Menggunakan **PostgreSQL** dengan **Prisma ORM** (`prisma/schema.prisma`, output client di `src/generated/prisma`).

| No | Nama Tabel DB | Model Prisma | Deskripsi & Kolom Utama |
|----|---------------|--------------|-------------------------|
| 1 | `admin_users` | `AdminUser` | Menyimpan akun administrator (`id` UUID PK, `name`, `username` unique, `email` unique, `password` hash bcrypt, `role` [`SUPER_ADMIN` \| `ADMIN`], `status` [`ACTIVE` \| `INACTIVE`], `created_at`, `updated_at`). |
| 2 | `dashboards` | `Dashboard` | Daftar modul dashboard yang dikelola (`id` UUID PK, `code` unique [19 kode modul + alias legacy], `name`, `admin_url`, `public_url`, `status`, `created_at`). |
| 3 | `user_dashboard_access` | `UserDashboardAccess` | Tabel pivot hak akses user ke modul dashboard (`id` UUID PK, `user_id` FK -> `admin_users`, `dashboard_id` FK -> `dashboards`, `granted_at`). Unique constraint pada `[user_id, dashboard_id]`, `onDelete: Cascade`. |
| 4 | `admin_sessions` | `AdminSession` | Sesi login aktif di Admin Pusat (`id` UUID PK, `token` unique, `user_id` FK -> `admin_users`, `expires_at`, `created_at`). |
| 5 | `admin_activity_logs` | `AdminActivityLog` | Audit trail aktivitas admin (`id` UUID PK, `user_id` FK -> `admin_users`, `action`, `dashboard_code`, `description`, `ip_address`, `created_at`). |
| 6 | `admin_sso_tokens` | `AdminSsoToken` | Token SSO sekali pakai (*one-time handoff*) (`id` UUID PK, `token_hash` SHA-256 unique, `user_id` FK -> `admin_users`, `dashboard_code`, `expires_at` [TTL 60 detik], `used_at`, `created_at`). |

---

## Mekanisme Update Data (CRUD, Replace, & Audit)

`apps/admin` **tidak memiliki fitur upload Excel**; seluruh perubahan data dilakukan melalui endpoint REST API dan transaksi database:

1. **Manajemen User & Hak Akses (`/api/users`)**:
   - **Create (`POST`)**: Membuat record baru di `admin_users`, otomatis membuat baris `dashboards` bila kode belum ada, dan menyisipkan relasi di `user_dashboard_access`.
   - **Update (`PUT`) — Pola *Partial Update* + *Replace Access***: Memperbarui profil/password pada `admin_users`. Apabila array `dashboardCodes` dikirimkan, seluruh hak akses lama user pada `user_dashboard_access` **dihapus (`deleteMany`) lalu diganti ulang (`create`)** sesuai daftar terbaru (*replace-on-user-access*).
2. **Alur SSO (`/api/auth/sso/create` & `/api/auth/sso/exchange`)**:
   - `create`: Membuat token acak 32-byte, menyimpan hash SHA-256 ke `admin_sso_tokens` (TTL 60 detik), dan menulis log `SSO_HANDOFF_CREATED`.
   - `exchange`: Memvalidasi hash token, memastikan `usedAt === null`, belum kedaluwarsa, `dashboardCode` cocok, user `ACTIVE`, dan memiliki sesi aktif di `admin_sessions`. Token langsung ditandai terpakai secara atomik (`updateMany` where `usedAt: null`) untuk mencegah *replay attack* dan *race condition*.
3. **Audit Log (`/api/logs`)**:
   - `GET`: Mengambil maksimal 100 log terbaru (`SUPER_ADMIN` melihat semua, `ADMIN` hanya melihat log miliknya).
   - `DELETE` (*khusus `SUPER_ADMIN`*): **Full Replace / Reset** seluruh isi tabel `admin_activity_logs` (`deleteMany({})`), lalu menyisipkan satu log baru `RESET_LOGS`.
4. **Seeding Data Awal (`prisma/seed.ts`)**:
   - Menggunakan **`upsert`** pada `dashboards` dan `admin_users` sehingga aman dijalankan ulang tanpa menduplikasi data master.

---

## Tech Stack, API & Menjalankan Aplikasi

- **Framework**: Next.js `16.3.1`, React `19.2.8`, Prisma `^6.4.0`, `bcryptjs`, Tailwind CSS `v4`
- **API Routes**:
  - `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/verify`
  - `POST /api/auth/sso/create`, `POST /api/auth/sso/exchange`
  - `GET / POST / PUT /api/users`
  - `GET / DELETE /api/logs`

### Environment Variables (`.env`)
Lihat `apps/admin/.env.example`:
- `DATABASE_URL`: String koneksi PostgreSQL untuk database admin (`costcontrol_admin`).
- `JWT_SECRET`: Secret signing session/auth Admin Pusat.
- `SSO_INTERNAL_URL`: Endpoint internal loopback (misal `http://127.0.0.1:3005`).
- `NEXT_PUBLIC_*_URL`: Daftar URL portal dan seluruh modul dashboard.

### Perintah Pengembangan
```bash
# Sinkronisasi database & seed awal
npx prisma generate --schema=apps/admin/prisma/schema.prisma
npx prisma db push --schema=apps/admin/prisma/schema.prisma
npx tsx apps/admin/prisma/seed.ts

# Menjalankan dev server (Port 3005)
npm run dev:admin
```
