"use client";

import { useCallback, useEffect, useState } from "react";
import {
  nurseryAdminService,
  NurseryScope,
} from "@/services/nurseryAdminService";
import {
  Search,
  Layers,
  ListChecks,
  MapPin,
  Table as TableIcon,
  ChevronLeft,
  ChevronRight,
  History,
  Package,
  Boxes,
  Calculator,
  Activity,
  RefreshCw,
  X,
} from "lucide-react";

type ColFormat = "text" | "number" | "decimal2" | "currency" | "excelDate";

interface ColumnDef {
  key: string;
  label: string;
  format?: ColFormat;
  align?: "left" | "right";
}

interface PreviewTabDef {
  key: string;
  label: string;
  icon: typeof TableIcon;
  columns: ColumnDef[];
}

const WIP_TABS: PreviewTabDef[] = [
  {
    key: "mastersheet",
    label: "MasterSheet",
    icon: TableIcon,
    columns: [
      { key: "lokasi", label: "Lokasi" },
      { key: "wilayah", label: "Wilayah" },
      { key: "luas", label: "Luas (Ha)", format: "decimal2", align: "right" },
      { key: "kodeBibit", label: "Kode Bibit" },
      { key: "jenisBibit", label: "Jenis Bibit" },
      { key: "kelasBibit", label: "Kelas Bibit" },
    ],
  },
  {
    key: "lokasi",
    label: "Data Lokasi",
    icon: MapPin,
    columns: [
      { key: "lokasi", label: "Lokasi" },
      { key: "wilayah", label: "Wilayah" },
      { key: "status", label: "Status" },
      { key: "kodeSbt", label: "Kode SBT" },
      { key: "umur", label: "Umur", format: "number", align: "right" },
      { key: "groupCost", label: "Group Cost" },
      { key: "keteranganGroupCost", label: "Keterangan" },
      { key: "pupuk", label: "Pupuk" },
      { key: "luas", label: "Luas", format: "decimal2", align: "right" },
      { key: "cost", label: "Cost", format: "currency", align: "right" },
      { key: "costHa", label: "Cost/Ha", format: "currency", align: "right" },
    ],
  },
  {
    key: "sbt",
    label: "Data SBT",
    icon: Layers,
    columns: [
      { key: "kodeSbt", label: "Kode SBT" },
      { key: "status", label: "Status" },
      { key: "pupuk", label: "Pupuk" },
      { key: "jenis", label: "Jenis" },
      { key: "kelas", label: "Kelas" },
      { key: "groupCost", label: "Group Cost" },
      { key: "umur", label: "Umur", format: "number", align: "right" },
      { key: "nilaiSbt", label: "Nilai SBT", format: "currency", align: "right" },
    ],
  },
  {
    key: "aktivitas",
    label: "Data Aktivitas",
    icon: ListChecks,
    columns: [
      { key: "lokasi", label: "Lokasi" },
      { key: "wilayah", label: "Wilayah" },
      { key: "kode", label: "Kode" },
      { key: "aktivitas", label: "Aktivitas" },
      { key: "groupCost", label: "Group Cost" },
      { key: "keteranganGroupCost", label: "Keterangan" },
      { key: "biaya", label: "Biaya", format: "currency", align: "right" },
      { key: "costHa", label: "Cost/Ha", format: "currency", align: "right" },
    ],
  },
  {
    key: "history_aktivitas",
    label: "History Aktivitas",
    icon: History,
    columns: [
      { key: "rowLabels", label: "Row Labels" },
      { key: "tanggalRealisasi", label: "Tanggal", format: "excelDate" },
      { key: "lokasi", label: "Lokasi" },
      { key: "kodeAktifitas", label: "Kode Aktivitas" },
      { key: "deskripsi", label: "Deskripsi" },
      { key: "actCostGroup", label: "Group" },
      { key: "satuanHasil", label: "UoM" },
      { key: "costTotal", label: "Cost Total", format: "currency", align: "right" },
      { key: "hasilTotal", label: "Hasil Total", format: "decimal2", align: "right" },
    ],
  },
  {
    key: "kelengkapan",
    label: "Kelengkapan",
    icon: Boxes,
    columns: [
      { key: "rowLabels", label: "Row Labels" },
      { key: "group", label: "Group" },
      { key: "kodeBahan", label: "Kode Bahan" },
      { key: "deskripsiBahan", label: "Deskripsi Bahan" },
      { key: "satuanHasil", label: "Satuan" },
      { key: "sumHasil", label: "Sum Hasil", format: "decimal2", align: "right" },
      { key: "sumResource", label: "Sum Resource", format: "decimal2", align: "right" },
      { key: "sumBiaya", label: "Sum Biaya", format: "currency", align: "right" },
    ],
  },
  {
    key: "akum_bahan",
    label: "Akumulasi Bahan",
    icon: Package,
    columns: [
      { key: "lokasi", label: "Lokasi" },
      { key: "kodeMaterial", label: "Kode Material" },
      { key: "deskripsiMaterial", label: "Deskripsi Material" },
      { key: "quantity", label: "Quantity", format: "decimal2", align: "right" },
    ],
  },
];

const HPP_TABS: PreviewTabDef[] = [
  {
    key: "mastersheet",
    label: "MasterSheet HPP",
    icon: TableIcon,
    columns: [
      { key: "idMaster", label: "ID Master" },
      { key: "lokasi", label: "Lokasi" },
      { key: "wilayah", label: "Wilayah" },
      { key: "jenisBibit", label: "Jenis Bibit" },
      { key: "kelasBibit", label: "Kelas Bibit" },
      { key: "status", label: "Status" },
      { key: "tanggalRawat", label: "Tgl Rawat" },
      { key: "tanggalTanam", label: "Tgl Tanam" },
      { key: "tanggalSelesaiPanen", label: "Selesai Panen" },
    ],
  },
  {
    key: "budget",
    label: "Data Budget",
    icon: Calculator,
    columns: [
      { key: "idBudget", label: "ID Budget" },
      { key: "group", label: "Group" },
      { key: "status", label: "Status" },
      { key: "periode", label: "Periode", format: "number", align: "right" },
      { key: "budget", label: "Budget", format: "currency", align: "right" },
    ],
  },
  {
    key: "lokasi",
    label: "Data Lokasi HPP",
    icon: MapPin,
    columns: [
      { key: "idLokasiHpp", label: "ID Lokasi HPP" },
      { key: "lokasi", label: "Lokasi" },
      { key: "wilayah", label: "Wilayah" },
      { key: "periode", label: "Periode", format: "number", align: "right" },
      { key: "tahun", label: "Tahun", format: "number", align: "right" },
      { key: "status", label: "Status" },
      { key: "group", label: "Group" },
      { key: "jenisBiaya", label: "Jenis Biaya" },
      { key: "qtyPanen", label: "Qty Hasil", format: "decimal2", align: "right" },
      { key: "luasPanen", label: "Luas Panen", format: "decimal2", align: "right" },
      { key: "biaya", label: "Biaya", format: "currency", align: "right" },
    ],
  },
  {
    key: "aktivitas",
    label: "Data Aktivitas HPP",
    icon: Activity,
    columns: [
      { key: "idAktivitas", label: "ID Aktivitas" },
      { key: "idMaster", label: "ID Master" },
      { key: "lokasi", label: "Lokasi" },
      { key: "aktivitas", label: "Aktivitas" },
      { key: "group", label: "Group" },
      { key: "uom", label: "UoM" },
      { key: "hasil", label: "Hasil", format: "decimal2", align: "right" },
      { key: "biaya", label: "Biaya", format: "currency", align: "right" },
    ],
  },
];

function formatCell(val: unknown, format: ColFormat = "text"): string {
  if (val === null || val === undefined || val === "") return "-";

  if (format === "excelDate") {
    const serial = Number(val);
    if (Number.isNaN(serial) || serial <= 0) return String(val);
    const date = new Date(Math.floor(serial - 25569) * 86400 * 1000);
    if (Number.isNaN(date.getTime())) return String(val);
    return date.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
  }

  if (format === "currency") {
    const num = Number(val);
    if (Number.isNaN(num)) return "-";
    return `Rp ${Math.round(num).toLocaleString("id-ID")}`;
  }

  if (format === "decimal2") {
    const num = Number(val);
    if (Number.isNaN(num) || num === 0) return "-";
    return num.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  if (format === "number") {
    const num = Number(val);
    if (Number.isNaN(num)) return "-";
    return num.toLocaleString("id-ID");
  }

  return String(val);
}

export default function AdminPreviewPage() {
  const [scope, setScope] = useState<NurseryScope>("wip");
  const [activeTable, setActiveTable] = useState<string>("mastersheet");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const limit = 50;

  // HPP filters
  const [filterWilayah, setFilterWilayah] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterPeriode, setFilterPeriode] = useState<string>("all");
  const [filterTahun, setFilterTahun] = useState<string>("all");

  const [filterOptions, setFilterOptions] = useState<{
    wilayahList: string[];
    statusList: string[];
    periodeList: number[];
    tahunList: number[];
  }>({ wilayahList: [], statusList: [], periodeList: [], tahunList: [] });

  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [totalRecords, setTotalRecords] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const tabs = scope === "wip" ? WIP_TABS : HPP_TABS;
  const activeTabMeta = tabs.find((t) => t.key === activeTable) || tabs[0];

  const loadPreview = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await nurseryAdminService.getPreview({
        scope,
        table: activeTabMeta.key,
        search: searchQuery,
        page,
        limit,
        wilayah: filterWilayah,
        status: filterStatus,
        periode: filterPeriode,
        tahun: filterTahun,
      });
      if (!res.success) {
        setErrorMessage(res.message || res.error || "Gagal memuat data preview.");
      }
      setRows(res.data || []);
      setTotalRecords(res.total || 0);
      setTotalPages(res.totalPages || 1);
      if (res.filterOptions) {
        setFilterOptions({
          wilayahList: res.filterOptions.wilayahList || [],
          statusList: res.filterOptions.statusList || [],
          periodeList: res.filterOptions.periodeList || [],
          tahunList: res.filterOptions.tahunList || [],
        });
      }
    } catch (err) {
      console.error("Failed to fetch Nursery preview:", err);
      setRows([]);
      setTotalRecords(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [
    scope,
    activeTabMeta.key,
    searchQuery,
    page,
    filterWilayah,
    filterStatus,
    filterPeriode,
    filterTahun,
  ]);

  useEffect(() => {
    loadPreview();
  }, [loadPreview]);

  const handleScopeChange = (nextScope: NurseryScope) => {
    setScope(nextScope);
    setActiveTable("mastersheet");
    setSearchQuery("");
    setPage(1);
    setFilterWilayah("all");
    setFilterStatus("all");
    setFilterPeriode("all");
    setFilterTahun("all");
  };

  const handleTableChange = (tableKey: string) => {
    setActiveTable(tableKey);
    setPage(1);
    setSearchQuery("");
    setFilterWilayah("all");
    setFilterStatus("all");
    setFilterPeriode("all");
    setFilterTahun("all");
  };

  const startRecord = totalRecords > 0 ? (page - 1) * limit + 1 : 0;
  const endRecord = Math.min(page * limit, totalRecords);

  return (
    <div className="space-y-5 font-sans">
      {/* Header + Pola B Scope Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#17231B] tracking-tight">
            Preview Data Database — Bibit Nursery
          </h1>
          <p className="text-xs sm:text-sm text-[#5F6B63] mt-1">
            Inspeksi seluruh data mentah tabel WIP Nursery (7 tabel) dan HPP Nursery (4 tabel).
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-white border border-[#DDE5DF] shadow-2xs self-start">
          <button
            type="button"
            onClick={() => handleScopeChange("wip")}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              scope === "wip"
                ? "bg-[#16823B] text-white shadow-2xs"
                : "text-[#5F6B63] hover:text-[#17231B] hover:bg-[#EAF3EC]"
            }`}
          >
            WIP Nursery (7 Tabel)
          </button>
          <button
            type="button"
            onClick={() => handleScopeChange("hpp")}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              scope === "hpp"
                ? "bg-[#16823B] text-white shadow-2xs"
                : "text-[#5F6B63] hover:text-[#17231B] hover:bg-[#EAF3EC]"
            }`}
          >
            HPP Nursery (4 Tabel)
          </button>
        </div>
      </div>

      {/* Main Card */}
      <div className="bg-white border border-[#DDE5DF] rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4">
        {/* Table Sub-Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-[#EAEFEB]">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTabMeta.key === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => handleTableChange(tab.key)}
                className={`inline-flex shrink-0 items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs whitespace-nowrap transition-all cursor-pointer ${
                  isActive
                    ? "bg-[#16823B] text-white font-bold shadow-2xs"
                    : "text-[#5F6B63] font-semibold hover:bg-[#EAF3EC] hover:text-[#17231B]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Search & Filter Row */}
        {errorMessage && (
          <div className="p-3 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold">
            {errorMessage}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
            <div className="relative w-full max-w-sm">
              <Search className="w-4 h-4 text-[#89938D] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={`Cari di ${activeTabMeta.label}...`}
                className="w-full pl-9 pr-8 py-2 rounded-xl text-xs bg-[#F8FAF9] border border-[#DDE5DF] text-[#17231B] placeholder:text-[#89938D] focus:outline-none focus:border-[#16823B] focus:bg-white"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setPage(1);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#89938D] hover:text-[#17231B]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {scope === "hpp" && activeTabMeta.key === "mastersheet" && (
              <>
                <select
                  value={filterWilayah}
                  onChange={(e) => {
                    setFilterWilayah(e.target.value);
                    setPage(1);
                  }}
                  className="px-3 py-2 rounded-xl text-xs bg-[#F8FAF9] border border-[#DDE5DF] text-[#17231B]"
                >
                  <option value="all">Semua Wilayah</option>
                  {filterOptions.wilayahList.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
                <select
                  value={filterStatus}
                  onChange={(e) => {
                    setFilterStatus(e.target.value);
                    setPage(1);
                  }}
                  className="px-3 py-2 rounded-xl text-xs bg-[#F8FAF9] border border-[#DDE5DF] text-[#17231B]"
                >
                  <option value="all">Semua Status</option>
                  {filterOptions.statusList.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </>
            )}

            {scope === "hpp" && activeTabMeta.key === "lokasi" && (
              <>
                <select
                  value={filterPeriode}
                  onChange={(e) => {
                    setFilterPeriode(e.target.value);
                    setPage(1);
                  }}
                  className="px-3 py-2 rounded-xl text-xs bg-[#F8FAF9] border border-[#DDE5DF] text-[#17231B]"
                >
                  <option value="all">Semua Periode</option>
                  {filterOptions.periodeList.map((p) => (
                    <option key={p} value={String(p)}>
                      Periode {p}
                    </option>
                  ))}
                </select>
                <select
                  value={filterTahun}
                  onChange={(e) => {
                    setFilterTahun(e.target.value);
                    setPage(1);
                  }}
                  className="px-3 py-2 rounded-xl text-xs bg-[#F8FAF9] border border-[#DDE5DF] text-[#17231B]"
                >
                  <option value="all">Semua Tahun</option>
                  {filterOptions.tahunList.map((t) => (
                    <option key={t} value={String(t)}>
                      {t}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-xs text-[#5F6B63] font-medium">
              Total: <strong className="text-[#17231B]">{totalRecords.toLocaleString("id-ID")}</strong> baris
            </span>
            <button
              type="button"
              onClick={loadPreview}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DDE5DF] bg-[#F8FAF9] hover:bg-[#EEF4F0] text-xs font-bold text-[#2C3830] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#16823B] ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Data Table */}
        <div className="border border-[#DDE5DF] rounded-xl overflow-x-auto max-h-[540px]">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-[#F8FAF9] text-[#5F6B63] uppercase text-[10px] font-bold sticky top-0 z-10 border-b border-[#DDE5DF]">
              <tr>
                <th className="px-3 py-3 w-12 text-center">#</th>
                {activeTabMeta.columns.map((col) => (
                  <th
                    key={col.key}
                    className={`px-3 py-3 whitespace-nowrap ${
                      col.align === "right" ? "text-right" : "text-left"
                    }`}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAEFEB]">
              {loading ? (
                <tr>
                  <td
                    colSpan={activeTabMeta.columns.length + 1}
                    className="py-12 text-center text-[#5F6B63]"
                  >
                    Memuat data {activeTabMeta.label}...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={activeTabMeta.columns.length + 1}
                    className="py-12 text-center text-[#89938D]"
                  >
                    Belum ada data pada tabel ini. Silakan unggah file Excel di menu Upload Data Excel.
                  </td>
                </tr>
              ) : (
                rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[#F8FAF9] transition-colors">
                    <td className="px-3 py-2.5 text-center text-[#89938D] font-mono">
                      {startRecord + idx}
                    </td>
                    {activeTabMeta.columns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-3 py-2.5 whitespace-nowrap ${
                          col.align === "right" ? "text-right font-mono" : "text-left"
                        }`}
                      >
                        {formatCell(row[col.key], col.format)}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1 text-xs text-[#5F6B63]">
          <span>
            Menampilkan <strong>{startRecord}</strong> – <strong>{endRecord}</strong> dari{" "}
            <strong>{totalRecords.toLocaleString("id-ID")}</strong> data
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#DDE5DF] bg-white hover:bg-[#F8FAF9] disabled:opacity-40 font-semibold cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Prev</span>
            </button>
            <span className="font-mono font-bold text-[#17231B]">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#DDE5DF] bg-white hover:bg-[#F8FAF9] disabled:opacity-40 font-semibold cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
