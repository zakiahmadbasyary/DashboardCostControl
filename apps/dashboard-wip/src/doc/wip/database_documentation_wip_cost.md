# Dokumentasi Database & ERD — Dashboard WIP Cost Control

Dokumen ini menjelaskan secara lengkap arsitektur database **Dashboard WIP (Work In Process Accounting)** untuk perkebunan Nanas PG 1 pada platform **Cost Control**, mencakup Entity Relationship Diagram (ERD), Physical Data Model (8 tabel PostgreSQL/Prisma), aturan bisnis (`kode_sbt`, `group_cost`, `row_labels`, `excluded_activity`), mekanisme upload/replace/update data, hingga alur query ke dashboard.

---

## 1. Ringkasan Arsitektur Database

- **DBMS**: PostgreSQL (`datasource db { provider = "postgresql" }`)
- **ORM & Schema**: Prisma ORM (`apps/dashboard-wip/prisma/schema.prisma`)
- **Total Tabel Fisik**: **8 Tabel** yang terbagi menjadi 3 kelompok fungsional:
  1. **Master & Referensi**: `mastersheet`, `sbt`, `excluded_activity`
  2. **Ringkasan Biaya & Aktivitas per Lokasi**: `lokasi`, `aktivitas`
  3. **Riwayat Transaksi & Rincian Material**: `history_aktivitas`, `kelengkapan`, `akum_bahan`

### Jenis Relasi Antar-Tabel
1. **Hard Foreign Key (`onDelete: Cascade`)**:
   - `mastersheet (1) ──< (N) lokasi` melalui kolom `lokasi`
   - `sbt (1) ──< (N) lokasi` melalui kolom `kode_sbt`
   - `mastersheet (1) ──< (N) aktivitas` melalui kolom `lokasi`
   - `mastersheet (1) ──< (N) akum_bahan` melalui kolom `lokasi`
2. **Soft / Logical Relation (Dikelola di Layer Query & Parser)**:
   - `mastersheet (1) ..< (N) history_aktivitas` melalui kolom `lokasi`
   - `history_aktivitas (1) ..< (N) kelengkapan` melalui kolom `row_labels`
   - `excluded_activity` bertindak sebagai **filter pengecualian** (`kode_aktivitas` / `kode` / `kode_aktifitas`) saat `is_active = true` pada query `aktivitas` dan `history_aktivitas`.

---

## 2. Entity Relationship Diagram (ERD)

### 2.1 Mermaid ERD (Detail Kolom & Kardinalitas)

```mermaid
erDiagram
    mastersheet {
        string lokasi PK "Identitas lokasi unik (contoh: 001A)"
        string wilayah "Kode wilayah (AW01 - AW07)"
        float luas "Luas areal (Ha)"
        string kode_bibit "Kode bibit lokasi"
        string jenis_bibit "Jenis bibit (Sucker, Crown, dll)"
        string kelas_bibit "Kelas bibit (Besar, Sedang, Kecil)"
        datetime created_at "Waktu dibuat"
        datetime updated_at "Waktu diperbarui"
    }

    sbt {
        string kode_sbt PK "Kode unik SBT / AUTO_GENERATED / DEFAULT_SBT"
        float nilai_sbt "Nilai standar budget target (Rp/Ha)"
        string status "Status tanaman / DEFAULT / AUTO_GENERATED"
        string pupuk "Jenis pupuk (opsional)"
        string jenis "Jenis bibit (opsional)"
        string kelas "Kelas bibit (opsional)"
        string group_cost "Kode/nama group cost (opsional)"
        int umur "Umur tanaman (opsional)"
        datetime created_at "Waktu dibuat"
        datetime updated_at "Waktu diperbarui"
    }

    lokasi {
        int id_lokasi PK "Auto increment"
        string lokasi FK "Ref -> mastersheet.lokasi (Cascade)"
        string status "Status lokasi/tanaman (NSSC, NFSC, NSFC)"
        string kode_sbt FK "Ref -> sbt.kode_sbt (Cascade)"
        int umur "Umur tanaman (0 - 21)"
        string group_cost "Kode group cost (ZN01 - ZN18)"
        string keterangan_group_cost "Nama group cost (opsional)"
        float cost "Total biaya aktual (Rp)"
        string pupuk "Jenis pupuk (opsional)"
        datetime created_at "Dipakai untuk indikator Last Update"
        datetime updated_at "Waktu diperbarui"
    }

    aktivitas {
        int id_aktivitas PK "Auto increment"
        string lokasi FK "Ref -> mastersheet.lokasi (Cascade)"
        string kode "Kode aktivitas (opsional)"
        string aktivitas "Nama/deskripsi aktivitas"
        string group_cost "Kode group cost"
        string keterangan_group_cost "Keterangan group cost (opsional)"
        float biaya "Biaya aktivitas (Rp)"
        datetime created_at "Waktu dibuat"
        datetime updated_at "Waktu diperbarui"
    }

    history_aktivitas {
        string row_labels PK "Kunci unik baris realisasi"
        int tanggal_realisasi "Serial date Excel (int)"
        string lokasi "Kode lokasi (indexed)"
        string kode_aktifitas "Kode aktivitas"
        string deskripsi "Deskripsi pekerjaan"
        string act_cost_group "Group biaya aktivitas (ZN / Deskripsi)"
        string satuan_hasil "UoM hasil (opsional)"
        float cost_charge "Biaya charge (default 0)"
        float hasil_charge "Hasil charge (default 0)"
        float cost_material "Biaya material (default 0)"
        float hasil_material "Hasil material (default 0)"
        float cost_upah "Biaya upah (default 0)"
        float hasil_upah "Hasil upah (default 0)"
        float cost_total "Total biaya (default 0)"
        float hasil_total "Total hasil (default 0)"
        datetime created_at "Waktu dibuat"
        datetime updated_at "Waktu diperbarui"
    }

    kelengkapan {
        int id PK "Auto increment"
        string row_labels "Logical ref -> history_aktivitas.row_labels (indexed)"
        string group "Group biaya (default empty)"
        string kode_bahan "Kode bahan/alat/lain-lain"
        string deskripsi_bahan "Deskripsi bahan/alat (opsional)"
        string satuan_hasil "Satuan hasil (opsional)"
        float sum_hasil "Total hasil (default 0)"
        float sum_resource "Total kuantitas resource (default 0)"
        float sum_biaya "Total realisasi biaya (default 0)"
        datetime created_at "Waktu dibuat"
        datetime updated_at "Waktu diperbarui"
    }

    akum_bahan {
        int id PK "Auto increment"
        string lokasi FK "Ref -> mastersheet.lokasi (Cascade)"
        string kode_material "Kode material"
        string deskripsi_material "Deskripsi material"
        float quantity "Kuantitas akumulasi pemakaian (default 0)"
        datetime created_at "Waktu dibuat"
        datetime updated_at "Waktu diperbarui"
    }

    excluded_activity {
        int id PK "Auto increment"
        string kode_aktivitas UK "Kode aktivitas yang diblacklist"
        string deskripsi "Alasan / deskripsi aktivitas"
        boolean is_active "Status aktif blacklist (default true)"
        datetime created_at "Waktu dibuat"
        datetime updated_at "Waktu diperbarui"
    }

    mastersheet ||--o{ lokasi : "1:N (FK onDelete Cascade)"
    sbt ||--o{ lokasi : "1:N (FK onDelete Cascade)"
    mastersheet ||--o{ aktivitas : "1:N (FK onDelete Cascade)"
    mastersheet ||--o{ akum_bahan : "1:N (FK onDelete Cascade)"
    mastersheet ||..o{ history_aktivitas : "1:N (Logical via lokasi)"
    history_aktivitas ||..o{ kelengkapan : "1:N (Logical via row_labels)"
    excluded_activity ||..o{ aktivitas : "Filter notIn (kode)"
    excluded_activity ||..o{ history_aktivitas : "Filter notIn (kode_aktifitas)"
```

### 2.2 Ringkasan Relasi Konseptual (ASCII)

```text
                    ┌───────────────────┐
                    │    mastersheet    │
                    │  PK: lokasi       │
                    └─────────┬─────────┘
                              │
        ┌─────────────────────┼─────────────────────┬ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─┐
        │ (1:N FK Cascade)    │ (1:N FK Cascade)    │ (1:N FK Cascade)         │ (1:N Logical)
        ▼                     ▼                     ▼                          ▼
┌───────────────┐    ┌────────────────┐    ┌────────────────┐      ┌─────────────────────┐
│    lokasi     │    │   aktivitas    │    │   akum_bahan   │      │  history_aktivitas  │
│ PK: id_lokasi │    │ PK: id_aktiv.  │    │ PK: id         │      │ PK: row_labels      │
│ FK: lokasi    │    │ FK: lokasi     │    │ FK: lokasi     │      │ IDX: lokasi         │
│ FK: kode_sbt  │    │ kode           │    └────────────────┘      │ kode_aktifitas      │
└───────┬───────┘    └────────┬───────┘                            └──────────┬──────────┘
        │                     │                                               │
        │ (N:1 FK Cascade)    │ (Filter notIn: kode_aktivitas)                │ (1:N Logical via row_labels)
        ▼                     │                                               ▼
┌───────────────┐             │    ┌───────────────────┐           ┌─────────────────────┐
│      sbt      │             └───>│ excluded_activity │<─(Filter)─│     kelengkapan     │
│ PK: kode_sbt  │                  │ UK: kode_aktivitas│           │ PK: id              │
└───────────────┘                  └───────────────────┘           │ IDX: row_labels     │
                                                                   └─────────────────────┘
```

---

## 3. Detail Physical Data Model (PDM) per Tabel

### 3.1 `mastersheet` (Model: `MasterSheet`)
Menyimpan data master profil setiap lokasi kebun nanas PG 1. Menjadi induk relasi bagi `lokasi`, `aktivitas`, dan `akum_bahan`.

| Kolom DB | Field Prisma | Tipe Data | Key / Constraint | Null | Sumber Header Excel yang Diterima (`upload`) |
|---|---|---|---|---|---|
| `lokasi` | `lokasi` | `String` | **PK** | NO | `lokasi`, `Lokasi` |
| `wilayah` | `wilayah` | `String` | - | NO | `wilayah`, `Wilayah` |
| `luas` | `luas` | `Float` | - | NO | `luas`, `Luas` (default `0`) |
| `kode_bibit` | `kodeBibit` | `String` | - | NO | `kode_bibit`, `kode bibit`, `Kode Bibit`, `kode bibit lokasi`, `Kode Bibit Lokasi`, `kode_bibit_lokasi` |
| `jenis_bibit` | `jenisBibit` | `String` | - | NO | `jenis_bibit`, `jenis`, `Jenis Bibit` |
| `kelas_bibit` | `kelasBibit` | `String` | - | NO | `kelas_bibit`, `kelas`, `Kelas Bibit` |
| `created_at` | `createdAt` | `DateTime` | `default(now())` | NO | Diisi otomatis sistem |
| `updated_at` | `updatedAt` | `DateTime` | `@updatedAt` | NO | Diisi otomatis sistem |

- **Deduplikasi saat upload**: Baris dengan `lokasi` sama pada file Excel akan di-overwrite oleh baris terakhir (`Map` by `lokasi`).

---

### 3.2 `sbt` (Model: `Sbt`)
Menyimpan referensi nilai **Standard Budget Target (SBT)** berdasarkan kode kombinasi tanaman dan group cost.

| Kolom DB | Field Prisma | Tipe Data | Key / Constraint | Null | Sumber Header Excel yang Diterima (`upload`) |
|---|---|---|---|---|---|
| `kode_sbt` | `kodeSbt` | `String` | **PK** | NO | `kode_sbt`, `kode sbt`, `Kode SBT`, `Kode`, `code_sbt`, `Code SBT` |
| `nilai_sbt` | `nilaiSbt` | `Float` | - | NO | `nilai_sbt`, `nilai sbt`, `Nilai SBT`, `SBT` (default `0`) |
| `status` | `status` | `String?` | - | YES | `status`, `Status` (atau `DEFAULT` / `AUTO_GENERATED`) |
| `pupuk` | `pupuk` | `String?` | - | YES | `pupuk`, `Pupuk` |
| `jenis` | `jenis` | `String?` | - | YES | `jenis`, `Jenis`, `jenis_bibit` |
| `kelas` | `kelas` | `String?` | - | YES | `kelas`, `Kelas`, `kelas_bibit` |
| `group_cost` | `groupCost` | `String?` | - | YES | `group_cost`, `group cost`, `Group Cost`, `GroupCost` |
| `umur` | `umur` | `Int?` | - | YES | `umur`, `Umur` |
| `created_at` | `createdAt` | `DateTime` | `default(now())` | NO | Diisi otomatis sistem |
| `updated_at` | `updatedAt` | `DateTime` | `@updatedAt` | NO | Diisi otomatis sistem |

---

### 3.3 `lokasi` (Model: `Lokasi`)
Menyimpan rincian biaya aktual per lokasi, umur tanaman, status, jenis pupuk, dan group cost, serta terhubung ke standar SBT-nya.

| Kolom DB | Field Prisma | Tipe Data | Key / Constraint | Null | Sumber Header Excel / Aturan |
|---|---|---|---|---|---|
| `id_lokasi` | `idLokasi` | `Int` | **PK** (`autoincrement()`) | NO | Generated by PostgreSQL |
| `lokasi` | `lokasi` | `String` | **FK** -> `mastersheet.lokasi` (`onDelete: Cascade`) | NO | `lokasi`, `Lokasi` (wajib ada di `mastersheet`, jika tidak ada -> baris di-skip) |
| `status` | `status` | `String` | `default("")` | NO | `status`, `Status` |
| `kode_sbt` | `kodeSbt` | `String` | **FK** -> `sbt.kode_sbt` (`onDelete: Cascade`) | NO | `kode_sbt` / hasil generate otomatis |
| `umur` | `umur` | `Int` | - | NO | `umur`, `Umur` (default `0`) |
| `group_cost` | `groupCost` | `String` | - | NO | `group_cost`, `GroupCost`, `group cost` (fallback ke `keterangan_group_cost` / `"General"`) |
| `keterangan_group_cost` | `keteranganGroupCost` | `String?` | - | YES | `keterangan_group_cost`, `Keterangan_Group_Cost`, `Keterangan Group Cost` |
| `cost` | `cost` | `Float` | - | NO | `cost`, `Cost` (default `0`) |
| `pupuk` | `pupuk` | `String?` | - | YES | `pupuk`, `Pupuk` |
| `created_at` | `createdAt` | `DateTime` | `default(now())` | NO | Dipakai endpoint `/api/dashboard/last-update` |
| `updated_at` | `updatedAt` | `DateTime` | `@updatedAt` | NO | Diisi otomatis sistem |

---

### 3.4 `aktivitas` (Model: `Aktivitas`)
Menyimpan rekapitulasi biaya aktivitas pekerjaan per lokasi dan group cost.

| Kolom DB | Field Prisma | Tipe Data | Key / Constraint | Null | Sumber Header Excel yang Diterima (`upload`) |
|---|---|---|---|---|---|
| `id_aktivitas` | `idAktivitas` | `Int` | **PK** (`autoincrement()`) | NO | Generated by PostgreSQL |
| `lokasi` | `lokasi` | `String` | **FK** -> `mastersheet.lokasi` (`onDelete: Cascade`) | NO | `lokasi`, `Lokasi` (wajib ada di `mastersheet`) |
| `kode` | `kode` | `String?` | Index `[lokasi, kode, groupCost]` | YES | `kode`, `Kode`, `Kode Aktifitas`, `kode_aktifitas`, `Kode Aktivitas`, `kode aktivitas` |
| `aktivitas` | `aktivitas` | `String` | - | NO | `aktivitas`, `Aktivitas` |
| `group_cost` | `groupCost` | `String` | Index `[lokasi, kode, groupCost]` | NO | `group_cost`, `GroupCost`, `Group`, `group cost` (fallback `"General"`) |
| `keterangan_group_cost` | `keteranganGroupCost` | `String?` | - | YES | `keterangan_group_cost`, `Keterangan Group Cost`, `Keterangan_Group_Cost` |
| `biaya` | `biaya` | `Float` | - | NO | `biaya`, `Biaya` (default `0`) |
| `created_at` | `createdAt` | `DateTime` | `default(now())` | NO | Diisi otomatis sistem |
| `updated_at` | `updatedAt` | `DateTime` | `@updatedAt` | NO | Diisi otomatis sistem |

---

### 3.5 `history_aktivitas` (Model: `HistoryAktivitas`)
Menyimpan riwayat detail transaksi realisasi harian/per baris (`row_labels`) lengkap dengan rincian biaya dan hasil untuk komponen **Charge**, **Material**, **Upah**, dan **Total**.

| Kolom DB | Field Prisma | Tipe Data | Key / Constraint | Null | Sumber Header Excel yang Diterima (`upload`) |
|---|---|---|---|---|---|
| `row_labels` | `rowLabels` | `String` | **PK** | NO | `Row Labels`, `row_labels`, `row labels`, `RowLabels`, `Row Label` |
| `tanggal_realisasi` | `tanggalRealisasi` | `Int` | Disimpan sebagai Excel serial integer | NO | `Tanggal Realisasi`, `tanggal_realisasi`, `Tanggal`, `tanggal` (string date otomatis dikonversi ke serial Excel) |
| `lokasi` | `lokasi` | `String` | Index `[lokasi]`, `[lokasi, kodeAktifitas, actCostGroup]` | NO | `lokasi`, `Lokasi` |
| `kode_aktifitas` | `kodeAktifitas` | `String` | Index | NO | `Kode Aktifitas`, `kode_aktifitas`, `Kode Aktivitas`, `kode aktivitas`, `Kode`, `kode` |
| `deskripsi` | `deskripsi` | `String` | - | NO | `Deskripsi`, `deskripsi`, `Aktivitas`, `aktivitas` |
| `act_cost_group` | `actCostGroup` | `String` | Index | NO | `Act Cost Group`, `act_cost_group`, `Act Cost group`, `Group Cost`, `group_cost`, `Group`, `group` |
| `satuan_hasil` | `satuanHasil` | `String?` | - | YES | `Satuan Hasil`, `satuan_hasil`, `UoM`, `uom` |
| `cost_charge` | `costCharge` | `Float` | `default(0)` | NO | `Cost Charge`, `cost_charge`, `Cost charge` |
| `hasil_charge` | `hasilCharge` | `Float` | `default(0)` | NO | `Hasil Charge`, `hasil_charge`, `Hasil charge` |
| `cost_material` | `costMaterial` | `Float` | `default(0)` | NO | `Cost Material`, `cost_material`, `Cost material` |
| `hasil_material` | `hasilMaterial` | `Float` | `default(0)` | NO | `Hasil Material`, `hasil_material`, `Hasil material` |
| `cost_upah` | `costUpah` | `Float` | `default(0)` | NO | `Cost Upah`, `cost_upah`, `Cost upah` |
| `hasil_upah` | `hasilUpah` | `Float` | `default(0)` | NO | `Hasil Upah`, `hasil_upah`, `Hasil upah` |
| `cost_total` | `costTotal` | `Float` | `default(0)` | NO | `Cost Total`, `cost_total`, `Total Cost`, `total_cost`, `Biaya`, `biaya` |
| `hasil_total` | `hasilTotal` | `Float` | `default(0)` | NO | `Hasil Total`, `hasil_total`, `Total Hasil`, `total_hasil` |
| `created_at` | `createdAt` | `DateTime` | `default(now())` | NO | Diisi otomatis sistem |
| `updated_at` | `updatedAt` | `DateTime` | `@updatedAt` | NO | Diisi otomatis sistem |

> **Catatan**: Berbeda dengan `lokasi`, `aktivitas`, dan `akum_bahan`, tabel `history_aktivitas` **tidak memiliki hard FK** ke `mastersheet` sehingga upload-nya bersifat independen dan hanya dideduplikasi berdasarkan `row_labels`.

---

### 3.6 `kelengkapan` (Model: `Kelengkapan`)
Menyimpan breakdown pemakaian bahan/alat/lain-lain untuk setiap entri `row_labels` pada `history_aktivitas` (ditampilkan ketika pengguna mengklik/membuka detail baris di History Aktivitas).

| Kolom DB | Field Prisma | Tipe Data | Key / Constraint | Null | Sumber Header Excel yang Diterima (`upload`) |
|---|---|---|---|---|---|
| `id` | `id` | `Int` | **PK** (`autoincrement()`) | NO | Generated by PostgreSQL |
| `row_labels` | `rowLabels` | `String` | Index `[rowLabels]` | NO | `Row Labels`, `row_labels`, `row labels`, `RowLabels`, `Row Label` |
| `group` | `group` | `String` | `default("")` | NO | `Group`, `group`, `Group Cost`, `group_cost` |
| `kode_bahan` | `kodeBahan` | `String` | - | NO | `Kode Bahan/Alat/Lainlain`, `kode_bahan`, `Kode Bahan`, `Kode Material`, `kode_material`, `Kode`, `kode` |
| `deskripsi_bahan` | `deskripsiBahan` | `String?` | - | YES | `Deskripsi Bahan/Alat/Lainlain`, `deskripsi_bahan`, `Deskripsi Bahan`, `Deskripsi Material`, `deskripsi_material`, `Deskripsi` |
| `satuan_hasil` | `satuanHasil` | `String?` | - | YES | `Satuan Hasil`, `satuan_hasil`, `UoM`, `uom` |
| `sum_hasil` | `sumHasil` | `Float` | `default(0)` | NO | `Sum of Hasil`, `sum_hasil`, `Hasil`, `hasil` |
| `sum_resource` | `sumResource` | `Float` | `default(0)` | NO | `Sum of Resource Bahan/Alat`, `sum_resource`, `Resource`, `resource`, `Quantity`, `quantity` |
| `sum_biaya` | `sumBiaya` | `Float` | `default(0)` | NO | `Sum of Total Realisasi Biaya`, `sum_biaya`, `Total Realisasi Biaya`, `biaya`, `Biaya`, `Cost`, `cost` |
| `created_at` | `createdAt` | `DateTime` | `default(now())` | NO | Diisi otomatis sistem |
| `updated_at` | `updatedAt` | `DateTime` | `@updatedAt` | NO | Diisi otomatis sistem |

---

### 3.7 `akum_bahan` (Model: `AkumBahan`)
Menyimpan akumulasi kuantitas material yang digunakan di suatu lokasi secara keseluruhan.

| Kolom DB | Field Prisma | Tipe Data | Key / Constraint | Null | Sumber Header Excel yang Diterima (`upload`) |
|---|---|---|---|---|---|
| `id` | `id` | `Int` | **PK** (`autoincrement()`) | NO | Generated by PostgreSQL |
| `lokasi` | `lokasi` | `String` | **FK** -> `mastersheet.lokasi` (`onDelete: Cascade`), Index `[lokasi]` | NO | `lokasi`, `Lokasi` (wajib ada di `mastersheet`) |
| `kode_material` | `kodeMaterial` | `String` | - | NO | `Kode Material`, `kode_material`, `Kode Bahan`, `kode_bahan`, `Kode`, `kode` |
| `deskripsi_material` | `deskripsiMaterial` | `String` | - | NO | `Deskripsi Material`, `deskripsi_material`, `Deskripsi Bahan`, `deskripsi_bahan`, `Deskripsi`, `deskripsi` |
| `quantity` | `quantity` | `Float` | `default(0)` | NO | `Quantity`, `quantity`, `Qty`, `qty`, `Jumlah`, `jumlah` |
| `created_at` | `createdAt` | `DateTime` | `default(now())` | NO | Diisi otomatis sistem |
| `updated_at` | `updatedAt` | `DateTime` | `@updatedAt` | NO | Diisi otomatis sistem |

---

### 3.8 `excluded_activity` (Model: `ExcludedActivity`)
Menyimpan daftar hitam (**blacklist**) kode aktivitas yang ingin disembunyikan dari tabel `Aktivitas` dan `History Aktivitas` di dashboard publik tanpa harus menghapus data sumbernya.

| Kolom DB | Field Prisma | Tipe Data | Key / Constraint | Null | Keterangan |
|---|---|---|---|---|---|
| `id` | `id` | `Int` | **PK** (`autoincrement()`) | NO | Generated by PostgreSQL |
| `kode_aktivitas` | `kodeAktivitas` | `String` | **Unique**, Index | NO | Kode aktivitas yang diblacklist |
| `deskripsi` | `deskripsi` | `String` | - | NO | Deskripsi aktivitas |
| `is_active` | `isActive` | `Boolean` | `default(true)` | NO | Jika `true`, kode ini difilter keluar (`notIn`) di query `/api/dashboard/activities` & `/api/dashboard/history-activities` |
| `created_at` | `createdAt` | `DateTime` | `default(now())` | NO | Diisi otomatis sistem |
| `updated_at` | `updatedAt` | `DateTime` | `@updatedAt` | NO | Diisi otomatis sistem |

---

## 4. Aturan Bisnis & Transformasi Data Penting

### 4.1 Aturan Pembentukan `kode_sbt` saat Upload `lokasi`
Berdasarkan `apps/dashboard-wip/src/app/api/admin/upload/route.ts`:
1. Sistem mengambil `jenisCode` dari karakter awal `mastersheet.jenis_bibit` (`S`, `C`, atau `N`, fallback `S`) dan `kelasCode` dari karakter awal `lokasi.kelas_bibit` / `mastersheet.kelas_bibit` (`B`, `S`, atau `K`, fallback `B`).
2. `gc = keterangan_group_cost || group_cost`.
3. Bentuk kode otomatis (`specificCode`):
   - Jika `status === "NSSC"`: `"NSSC" + gc + umur`
   - Jika selain `"NSSC"` (misal `NFSC` / `NSFC`): `status + pupuk + jenisCode + kelasCode + gc + umur`
4. Penentuan `finalKodeSbt`:
   - Jika file Excel menyertakan kolom `kode_sbt` yang **sudah terdaftar** di tabel `sbt`, gunakan nilai tersebut.
   - Jika tidak, cek atau gunakan `specificCode`.
   - Jika `specificCode` belum ada di tabel `sbt`, sistem **otomatis menyisipkannya** ke tabel `sbt` dengan `nilai_sbt = 0` dan `status = "AUTO_GENERATED"` (`skipDuplicates: true`) agar constraint FK terpenuhi.
   - Fallback terakhir menggunakan `DEFAULT_SBT` (`nilai_sbt = 0`, `status = "DEFAULT"`, `group_cost = "Semua"`).

### 4.2 Mapping Group Cost (`ZN01` – `ZN18`)
Pada `src/lib/filterUtils.ts`, nama/kode group cost dinormalisasi dan diurutkan berdasarkan daftar standar **ZN01–ZN18** (mulai dari `ZN01 Land Preparation`, `ZN02 Seedling Allocation`, ..., `ZN13 Sprinkle/Irrigation`, `ZN14 Guard/Pull/Labour Transportation`, hingga `ZN18 Deepening Lagoon Allocation`). Variasi ejaan di Excel seperti `Springkle/Irrigation` atau `Transportasion` ditangani secara otomatis saat filter query.

---

## 5. Mekanisme Update Data (Replace vs Incremental Upsert)

### 5.1 Upload Excel (`POST /api/admin/upload`)
- **Batas & Format**: Maksimal **50 MB**, mendukung `.xlsx`, `.xls`, dan `.csv`, dijalankan dalam transaksi Prisma (`maxWait: 60s`, `timeout: 300s`).
- **Arsip File**: Sebelum disimpan ke database, buffer file diarsipkan via `storage.saveArchiveFile()` ke `STORAGE_PATH/excelWIP/<category>` (default `./storage`) dengan rotasi otomatis menyimpan maksimal **3 file terbaru**.
- **Mode Penyimpanan — FULL REPLACE**:
  Seluruh 7 kategori upload Excel menggunakan mode **Full Replace** (`deleteMany()` lalu bulk `createMany` per 2.500–3.000 baris):
  1. `mastersheet` -> replace `mastersheet` *(memicu `onDelete: Cascade` ke `lokasi`, `aktivitas`, dan `akum_bahan`)*
  2. `sbt` -> replace `sbt` *(memicu `onDelete: Cascade` ke `lokasi`)*
  3. `lokasi` -> wajib `mastersheet` ada; auto-upsert `DEFAULT_SBT` & auto-create SBT baru; replace `lokasi`
  4. `aktivitas` -> wajib `mastersheet` ada; skip lokasi tak terdaftar; replace `aktivitas`
  5. `history_aktivitas` -> independen; deduplikasi by `row_labels`; replace `history_aktivitas`
  6. `kelengkapan` -> independen; replace `kelengkapan`
  7. `akum_bahan` -> wajib `mastersheet` ada; skip lokasi tak terdaftar; replace `akum_bahan`

> **Urutan Upload Wajib**: Karena `mastersheet` dan `sbt` memiliki relasi `onDelete: Cascade`, pengunggahan ulang `mastersheet` akan ikut mengosongkan tabel `lokasi`, `aktivitas`, dan `akum_bahan`. Selalu unggah sesuai urutan: **`mastersheet` -> `sbt` -> `lokasi` -> `aktivitas` -> `history_aktivitas` -> `kelengkapan` -> `akum_bahan`**.

### 5.2 Manajemen Blacklist (`excluded_activity` via `/api/admin/excluded-activities`)
Berbeda dengan upload Excel, tabel `excluded_activity` menggunakan mode **inkremental (non-replace)**:
- `POST`: **Upsert** per `kode_aktivitas` (menambah kode baru atau mengaktifkan kembali kode lama dengan `isActive: true`).
- `PATCH`: **Update** status `isActive` (`true` / `false`) berdasarkan `id`.
- `DELETE`: Menghapus baris tertentu berdasarkan array `ids`.

### 5.3 Reset Tabel (`POST /api/admin/reset`)
Menghapus seluruh baris data (`deleteMany()`) pada satu kategori yang dipilih (`mastersheet`, `sbt`, `lokasi`, `aktivitas`, `history_aktivitas`, `kelengkapan`, `akum_bahan`) tanpa mengubah struktur kolom tabel.

---

## 6. Pemetaan Konsumsi API Dashboard

| Endpoint API | Tabel Sumber | Join / Filter Kunci | Output & Kalkulasi Utama |
|---|---|---|---|
| `GET /api/dashboard/locations` | `lokasi`, `mastersheet`, `sbt` | `lokasi` JOIN `mastersheet` & `sbt` | Agregasi `SUM(cost)` per `lokasi`, `costHa = ROUND(cost / luas)`. |
| `GET /api/dashboard/trend` | `lokasi`, `mastersheet` | `lokasi` JOIN `mastersheet` | Grouping per `(wilayah, umur)` untuk umur `0–21`, `costHaJuta = (SUM(cost) / SUM(luas_unik)) / 1.000.000`. |
| `GET /api/dashboard/group-costs` | `lokasi`, `mastersheet`, `sbt` | Filter `lokasi` + JOIN `mastersheet` & `sbt` | Breakdown `costHa` per `groupCost` dibandingkan terhadap `sbt.nilaiSbt`, diurutkan `ZN01–ZN18`. |
| `GET /api/dashboard/activities` | `aktivitas`, `mastersheet`, `lokasi`, `excluded_activity` | Filter `kode NOT IN excluded_activity(isActive=true)` + JOIN `mastersheet` | Daftar aktivitas per lokasi/group cost beserta `costHa = ROUND(biaya / luas)`. |
| `GET /api/dashboard/history-activities` | `history_aktivitas`, `excluded_activity` | Filter `lokasi`, `act_cost_group`, & `kode_aktifitas NOT IN excluded_activity(isActive=true)` | Daftar realisasi aktivitas urut `tanggal_realisasi ASC` beserta detail charge/material/upah. |
| `GET /api/dashboard/kelengkapan` | `kelengkapan` | Filter `row_labels` (case-insensitive) | Rincian bahan/alat (`kode_bahan`, `sum_hasil`, `sum_resource`, `sum_biaya`) untuk satu baris `history_aktivitas`. |
| `GET /api/dashboard/akum-bahan` | `akum_bahan` | Filter `lokasi` (case-insensitive) | Daftar total akumulasi pemakaian material per lokasi. |
| `GET /api/dashboard/last-update` | `lokasi` | `ORDER BY created_at DESC LIMIT 1` | Timestamp update terakhir yang ditampilkan pada Top Navbar WIP. |
