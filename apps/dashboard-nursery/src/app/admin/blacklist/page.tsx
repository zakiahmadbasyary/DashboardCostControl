"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { safeParseJson } from "@/services/nurseryAdminService";
import {
  Ban,
  Plus,
  Trash2,
  Save,
  ClipboardList,
  Search,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  X,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";

interface ExcludedItem {
  id: number;
  kodeAktivitas: string;
  deskripsi: string;
  isActive: boolean;
  createdAt: string;
}

interface InputRow {
  id: string;
  kodeAktivitas: string;
  deskripsi: string;
}

const createEmptyRows = (): InputRow[] => [
  { id: `r-${Date.now()}-1`, kodeAktivitas: "", deskripsi: "" },
  { id: `r-${Date.now()}-2`, kodeAktivitas: "", deskripsi: "" },
  { id: `r-${Date.now()}-3`, kodeAktivitas: "", deskripsi: "" },
];

export default function AdminBlacklistPage() {
  const [excludedList, setExcludedList] = useState<ExcludedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [inputRows, setInputRows] = useState<InputRow[]>(createEmptyRows);
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/excluded-activities", { cache: "no-store" });
      const { parsed: json } = await safeParseJson<{
        success?: boolean;
        data?: ExcludedItem[];
        message?: string;
        error?: string;
      }>(res);
      if (json?.success && Array.isArray(json.data)) {
        setExcludedList(json.data);
      } else if (!res.ok) {
        setMessage({
          type: "error",
          text: json?.message || json?.error || `Gagal memuat data blacklist (HTTP ${res.status}).`,
        });
      }
    } catch (err) {
      console.error("Error loading blacklist:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const handleSave = async () => {
    const valid = inputRows
      .map((r) => ({
        kodeAktivitas: r.kodeAktivitas.trim(),
        deskripsi: r.deskripsi.trim(),
      }))
      .filter((r) => r.kodeAktivitas.length > 0);

    if (valid.length === 0) {
      setMessage({ type: "error", text: "Isi minimal 1 kode aktivitas sebelum menyimpan." });
      return;
    }

    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/excluded-activities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: valid }),
      });
      const { parsed: json } = await safeParseJson<{
        success?: boolean;
        message?: string;
        error?: string;
      }>(res);
      if (!res.ok || !json?.success) {
        setMessage({
          type: "error",
          text: json?.message || json?.error || `Gagal menyimpan blacklist (HTTP ${res.status}).`,
        });
      } else {
        setMessage({ type: "success", text: json.message || "Berhasil disimpan." });
        setInputRows(createEmptyRows());
        fetchList();
      }
    } catch {
      setMessage({ type: "error", text: "Terjadi kesalahan jaringan." });
    } finally {
      setSaving(false);
    }
  };

  const handleParsePaste = () => {
    const lines = pasteText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const parsed: InputRow[] = lines.map((line, idx) => {
      const parts = line.split(/\t|;|,/);
      return {
        id: `p-${Date.now()}-${idx}`,
        kodeAktivitas: (parts[0] || "").trim(),
        deskripsi: (parts.slice(1).join(" ") || "").trim(),
      };
    });

    if (parsed.length > 0) {
      setInputRows(parsed);
    }
    setPasteText("");
    setShowPasteModal(false);
  };

  const handleToggleActive = async (item: ExcludedItem) => {
    try {
      const res = await fetch("/api/admin/excluded-activities", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, isActive: !item.isActive }),
      });
      const { parsed: json } = await safeParseJson<{ success?: boolean }>(res);
      if (json?.success) {
        setExcludedList((prev) =>
          prev.map((x) => (x.id === item.id ? { ...x, isActive: !item.isActive } : x))
        );
      }
    } catch (err) {
      console.error("Failed to toggle status:", err);
    }
  };

  const handleBulkDelete = async (ids: number[]) => {
    if (ids.length === 0) return;
    setDeleting(true);
    try {
      const res = await fetch("/api/admin/excluded-activities", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      const { parsed: json } = await safeParseJson<{
        success?: boolean;
        message?: string;
        error?: string;
      }>(res);
      if (json?.success) {
        setMessage({ type: "success", text: json.message || "Berhasil dihapus." });
        setSelectedIds([]);
        fetchList();
      } else {
        setMessage({
          type: "error",
          text: json?.message || json?.error || `Gagal menghapus data (HTTP ${res.status}).`,
        });
      }
    } finally {
      setDeleting(false);
    }
  };

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return excludedList;
    return excludedList.filter(
      (item) =>
        item.kodeAktivitas.toLowerCase().includes(q) ||
        item.deskripsi.toLowerCase().includes(q)
    );
  }, [excludedList, searchQuery]);

  return (
    <div className="space-y-6 font-sans">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#17231B] flex items-center gap-2">
          <Ban className="w-6 h-6 text-[#16823B]" />
          <span>Blacklist Aktivitas — WIP Nursery</span>
        </h1>
        <p className="text-xs sm:text-sm text-[#5F6B63] mt-1">
          Kelola daftar kode aktivitas yang dikecualikan dari perhitungan biaya WIP Nursery (`wip_excluded_activity`).
        </p>
      </div>

      {message && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 ${
            message.type === "error"
              ? "bg-rose-50 border-rose-200 text-rose-700"
              : "bg-[#EAF3EC] border-[#CBE0D1] text-[#16823B]"
          }`}
        >
          <div className="flex items-center gap-2 font-semibold">
            {message.type === "error" ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
          <button type="button" onClick={() => setMessage(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Input Section */}
      <div className="bg-white border border-[#DDE5DF] rounded-2xl p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#17231B]">
              Tambah Kode Aktivitas ke Blacklist
            </h2>
            <p className="text-xs text-[#5F6B63]">
              Masukkan kode aktivitas secara manual atau gunakan Quick Paste dari Excel.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPasteModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DDE5DF] bg-[#F8FAF9] hover:bg-[#EEF4F0] text-xs font-bold text-[#2C3830] cursor-pointer"
            >
              <ClipboardList className="w-4 h-4 text-[#16823B]" />
              <span>Quick Paste</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setInputRows((prev) => [
                  ...prev,
                  { id: `r-${Date.now()}`, kodeAktivitas: "", deskripsi: "" },
                ])
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DDE5DF] bg-[#F8FAF9] hover:bg-[#EEF4F0] text-xs font-bold text-[#2C3830] cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#16823B]" />
              <span>Tambah Baris</span>
            </button>
          </div>
        </div>

        <div className="space-y-2">
          {inputRows.map((row, idx) => (
            <div key={row.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <span className="hidden sm:block sm:col-span-1 text-center text-xs text-[#89938D] font-mono">
                {idx + 1}
              </span>
              <input
                type="text"
                value={row.kodeAktivitas}
                onChange={(e) =>
                  setInputRows((prev) =>
                    prev.map((r) => (r.id === row.id ? { ...r, kodeAktivitas: e.target.value } : r))
                  )
                }
                placeholder="Kode Aktivitas (cth: 1113111511)"
                className="sm:col-span-4 px-3 py-2 rounded-xl border border-[#DDE5DF] bg-[#F8FAF9] text-xs focus:outline-none focus:border-[#16823B] focus:bg-white"
              />
              <input
                type="text"
                value={row.deskripsi}
                onChange={(e) =>
                  setInputRows((prev) =>
                    prev.map((r) => (r.id === row.id ? { ...r, deskripsi: e.target.value } : r))
                  )
                }
                placeholder="Deskripsi Aktivitas"
                className="sm:col-span-6 px-3 py-2 rounded-xl border border-[#DDE5DF] bg-[#F8FAF9] text-xs focus:outline-none focus:border-[#16823B] focus:bg-white"
              />
              <button
                type="button"
                onClick={() =>
                  setInputRows((prev) => {
                    const next = prev.filter((r) => r.id !== row.id);
                    return next.length > 0 ? next : createEmptyRows();
                  })
                }
                className="sm:col-span-1 p-2 rounded-xl text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                title="Hapus baris"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#16823B] hover:bg-[#126B30] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? "Menyimpan..." : "Simpan ke Blacklist"}</span>
          </button>
        </div>
      </div>

      {/* Saved List */}
      <div className="bg-white border border-[#DDE5DF] rounded-2xl p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full max-w-sm">
            <Search className="w-4 h-4 text-[#89938D] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kode atau deskripsi..."
              className="w-full pl-9 pr-4 py-2 rounded-xl text-xs bg-[#F8FAF9] border border-[#DDE5DF] focus:outline-none focus:border-[#16823B] focus:bg-white"
            />
          </div>

          <div className="flex items-center gap-2">
            {selectedIds.length > 0 && (
              <button
                type="button"
                disabled={deleting}
                onClick={() => handleBulkDelete(selectedIds)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus ({selectedIds.length})</span>
              </button>
            )}
            <button
              type="button"
              onClick={fetchList}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DDE5DF] bg-[#F8FAF9] text-xs font-bold text-[#2C3830] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#16823B] ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        <div className="border border-[#DDE5DF] rounded-xl overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-[#F8FAF9] text-[#5F6B63] uppercase text-[10px] font-bold border-b border-[#DDE5DF]">
              <tr>
                <th className="px-3 py-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={
                      filteredList.length > 0 && selectedIds.length === filteredList.length
                    }
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? filteredList.map((x) => x.id) : [])
                    }
                  />
                </th>
                <th className="px-3 py-3">Kode Aktivitas</th>
                <th className="px-3 py-3">Deskripsi</th>
                <th className="px-3 py-3 text-center">Status</th>
                <th className="px-3 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAEFEB]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#5F6B63]">
                    Memuat daftar blacklist...
                  </td>
                </tr>
              ) : filteredList.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#89938D]">
                    Belum ada aktivitas di daftar blacklist.
                  </td>
                </tr>
              ) : (
                filteredList.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F8FAF9]">
                    <td className="px-3 py-2.5 text-center">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(item.id)}
                        onChange={(e) =>
                          setSelectedIds((prev) =>
                            e.target.checked
                              ? [...prev, item.id]
                              : prev.filter((id) => id !== item.id)
                          )
                        }
                      />
                    </td>
                    <td className="px-3 py-2.5 font-mono font-bold text-[#17231B]">
                      {item.kodeAktivitas}
                    </td>
                    <td className="px-3 py-2.5 text-[#5F6B63]">{item.deskripsi}</td>
                    <td className="px-3 py-2.5 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(item)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                          item.isActive
                            ? "bg-[#EAF3EC] text-[#16823B]"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {item.isActive ? (
                          <>
                            <ToggleRight className="w-4 h-4" />
                            <span>Aktif</span>
                          </>
                        ) : (
                          <>
                            <ToggleLeft className="w-4 h-4" />
                            <span>Nonaktif</span>
                          </>
                        )}
                      </button>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleBulkDelete([item.id])}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Hapus"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Paste Modal */}
      {showPasteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white border border-[#DDE5DF] rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-[#17231B]">
                Quick Paste dari Excel
              </h3>
              <button type="button" onClick={() => setShowPasteModal(false)}>
                <X className="w-5 h-5 text-[#5F6B63]" />
              </button>
            </div>
            <p className="text-xs text-[#5F6B63]">
              Tempel daftar kode aktivitas (satu baris per aktivitas, pisahkan kode &amp; deskripsi dengan Tab/koma/titik koma).
            </p>
            <textarea
              rows={6}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={"1113111511\tChopping\n1113111512\tHarrowing"}
              className="w-full p-3 rounded-xl border border-[#DDE5DF] bg-[#F8FAF9] text-xs font-mono focus:outline-none focus:border-[#16823B]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPasteModal(false)}
                className="px-4 py-2 rounded-xl border border-[#DDE5DF] text-xs font-bold text-[#5F6B63] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleParsePaste}
                className="px-4 py-2 rounded-xl bg-[#16823B] text-white text-xs font-bold cursor-pointer"
              >
                Terapkan ke Form
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
