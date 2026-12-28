"use client";

import { useRef, useState } from "react";
import {
  nurseryAdminService,
  NurseryScope,
  UploadProgress,
} from "@/services/nurseryAdminService";
import {
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Info,
  Trash2,
  Download,
  Layers,
  MapPin,
  Activity,
  History,
  Boxes,
  Package,
  Table as TableIcon,
  Calculator,
  ShieldAlert,
} from "lucide-react";

interface UploadCardMeta {
  key: string;
  step: string;
  title: string;
  target: string;
  description: string;
  icon: typeof TableIcon;
}

const WIP_CARDS: UploadCardMeta[] = [
  {
    key: "mastersheet",
    step: "Langkah 1",
    title: "MasterSheet",
    target: "Target: wip_mastersheet",
    description: "Data master lokasi Nursery, wilayah, luas, kode bibit, jenis, dan kelas bibit.",
    icon: TableIcon,
  },
  {
    key: "sbt",
    step: "Langkah 2",
    title: "Data SBT",
    target: "Target: wip_sbt",
    description: "Master Standar Biaya Tanam (SBT) per status, pupuk, jenis, kelas, dan umur.",
    icon: Layers,
  },
  {
    key: "lokasi",
    step: "Langkah 3",
    title: "Data Lokasi",
    target: "Target: wip_lokasi",
    description: "Rincian biaya per lokasi, umur, group cost, dan keterkaitannya dengan SBT.",
    icon: MapPin,
  },
  {
    key: "aktivitas",
    step: "Langkah 4",
    title: "Data Aktivitas",
    target: "Target: wip_aktivitas",
    description: "Rekap biaya aktivitas perawatan Nursery per lokasi dan group cost.",
    icon: Activity,
  },
  {
    key: "history_aktivitas",
    step: "Langkah 5",
    title: "History Aktivitas",
    target: "Target: wip_history_aktivitas",
    description: "Riwayat transaksi aktivitas harian (charge, material, upah, dan total hasil).",
    icon: History,
  },
  {
    key: "kelengkapan",
    step: "Langkah 6",
    title: "Kelengkapan",
    target: "Target: wip_kelengkapan",
    description: "Detail pemakaian bahan, alat, dan resource per Row Labels aktivitas.",
    icon: Boxes,
  },
  {
    key: "akum_bahan",
    step: "Langkah 7",
    title: "Akumulasi Bahan",
    target: "Target: wip_akum_bahan",
    description: "Akumulasi kuantitas pemakaian material/pupuk per lokasi Nursery.",
    icon: Package,
  },
];

const HPP_CARDS: UploadCardMeta[] = [
  {
    key: "mastersheet",
    step: "Langkah 1",
    title: "MasterSheet HPP",
    target: "Target: hpp_mastersheet",
    description: "Data master lokasi siklus HPP Nursery beserta tanggal rawat, tanam, dan panen.",
    icon: TableIcon,
  },
  {
    key: "budget",
    step: "Langkah 2",
    title: "Data Budget",
    target: "Target: hpp_budget",
    description: "Master anggaran HPP Nursery berdasarkan group cost, status, dan periode.",
    icon: Calculator,
  },
  {
    key: "lokasi",
    step: "Langkah 3",
    title: "Data Lokasi HPP",
    target: "Target: hpp_lokasi",
    description: "Realisasi biaya, kuantitas hasil bibit, dan luas per periode dan status.",
    icon: MapPin,
  },
  {
    key: "aktivitas",
    step: "Langkah 4",
    title: "Data Aktivitas HPP",
    target: "Target: hpp_aktivitas",
    description: "Rincian biaya dan hasil per aktivitas produksi Nursery per siklus.",
    icon: Activity,
  },
];

export default function AdminUploadPage() {
  const [scope, setScope] = useState<NurseryScope>("wip");
  const [progressMap, setProgressMap] = useState<Record<string, UploadProgress | null>>({});
  const [resetTarget, setResetTarget] = useState<{ key: string; label: string } | null>(null);
  const [resetting, setResetting] = useState(false);

  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const cards = scope === "wip" ? WIP_CARDS : HPP_CARDS;
  const stateKey = (k: string) => `${scope}:${k}`;

  const handleFileChange = async (cardKey: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const id = stateKey(cardKey);
    await nurseryAdminService.uploadFile(scope, cardKey, file, (progress) => {
      setProgressMap((prev) => ({ ...prev, [id]: progress }));
    });
    e.target.value = "";
  };

  const handleConfirmReset = async () => {
    if (!resetTarget) return;
    setResetting(true);
    try {
      const res = await nurseryAdminService.resetCategory(scope, resetTarget.key);
      if (resetTarget.key === "all") {
        const cleared: Record<string, UploadProgress | null> = {};
        for (const c of cards) {
          cleared[stateKey(c.key)] = null;
        }
        cleared[stateKey(cards[0].key)] = {
          fileName: "-",
          fileSize: 0,
          status: res.success ? "success" : "error",
          progressPercentage: 100,
          message: res.message,
        };
        setProgressMap((prev) => ({ ...prev, ...cleared }));
      } else {
        setProgressMap((prev) => ({
          ...prev,
          [stateKey(resetTarget.key)]: {
            fileName: "-",
            fileSize: 0,
            status: res.success ? "success" : "error",
            progressPercentage: 100,
            message: res.message,
          },
        }));
      }
    } finally {
      setResetting(false);
      setResetTarget(null);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Header + Scope Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#17231B] tracking-tight">
            Upload Data Excel — Bibit Nursery
          </h1>
          <p className="text-xs sm:text-sm text-[#5F6B63] mt-1">
            Kelola import berkas Excel dan reset database untuk modul WIP Nursery dan HPP Nursery.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Pola B Pill Switcher [WIP | HPP] */}
          <div className="inline-flex p-1 rounded-xl bg-white border border-[#DDE5DF] shadow-2xs">
            <button
              type="button"
              onClick={() => setScope("wip")}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                scope === "wip"
                  ? "bg-[#16823B] text-white shadow-2xs"
                  : "text-[#5F6B63] hover:text-[#17231B] hover:bg-[#EAF3EC]"
              }`}
            >
              WIP Nursery (7 Berkas)
            </button>
            <button
              type="button"
              onClick={() => setScope("hpp")}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                scope === "hpp"
                  ? "bg-[#16823B] text-white shadow-2xs"
                  : "text-[#5F6B63] hover:text-[#17231B] hover:bg-[#EAF3EC]"
              }`}
            >
              HPP Nursery (4 Berkas)
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              setResetTarget({
                key: "all",
                label: scope === "wip" ? "Seluruh Data WIP Nursery" : "Seluruh Data HPP Nursery",
              })
            }
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Reset Semua {scope.toUpperCase()}</span>
          </button>
        </div>
      </div>

      {/* Info Banner */}
      <div className="bg-[#EAF3EC] border border-[#CBE0D1] rounded-2xl p-4 sm:p-5 flex items-start gap-3">
        <Info className="w-5 h-5 text-[#16823B] shrink-0 mt-0.5" />
        <div className="text-xs text-[#17231B] space-y-1">
          <p className="font-bold">
            {scope === "wip"
              ? "Ketentuan & Urutan Upload WIP Nursery:"
              : "Ketentuan & Urutan Upload HPP Nursery:"}
          </p>
          {scope === "wip" ? (
            <ul className="list-disc pl-4 space-y-0.5 text-[#2C3830]">
              <li>
                Unggah <strong>MasterSheet</strong> (Langkah 1) dan <strong>Data SBT</strong> (Langkah 2) terlebih dahulu sebelum Data Lokasi, Data Aktivitas, dan Akumulasi Bahan.
              </li>
              <li>
                Mode import bersifat <strong>Replace</strong> per kartu tabel (`wip_*`) tanpa menyentuh tabel HPP Nursery.
              </li>
            </ul>
          ) : (
            <ul className="list-disc pl-4 space-y-0.5 text-[#2C3830]">
              <li>
                Unggah <strong>MasterSheet HPP</strong> (Langkah 1) dan <strong>Data Budget</strong> (Langkah 2) terlebih dahulu sebelum Data Lokasi HPP &amp; Data Aktivitas HPP.
              </li>
              <li>
                Data Lokasi HPP disinkronkan per periode &amp; tahun, dan Aktivitas HPP disinkronkan per `id_master` tanpa menyentuh tabel WIP Nursery.
              </li>
            </ul>
          )}
        </div>
      </div>

      {/* Upload Cards Grid */}
      <div
        className={`grid grid-cols-1 md:grid-cols-2 ${
          scope === "wip" ? "lg:grid-cols-3" : "lg:grid-cols-2"
        } gap-5`}
      >
        {cards.map((card) => {
          const Icon = card.icon;
          const id = stateKey(card.key);
          const progress = progressMap[id];
          const isProcessing =
            progress?.status === "uploading" || progress?.status === "validating";

          return (
            <div
              key={id}
              className="bg-white border border-[#DDE5DF] rounded-2xl p-5 shadow-2xs flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#EAF3EC] text-[#16823B] border border-[#CBE0D1]">
                    {card.step}
                  </span>
                  <div className="w-9 h-9 rounded-xl bg-[#F8FAF9] border border-[#DDE5DF] text-[#16823B] flex items-center justify-center">
                    <Icon className="w-4.5 h-4.5" />
                  </div>
                </div>

                <div>
                  <h2 className="text-base font-extrabold text-[#17231B]">{card.title}</h2>
                  <p className="text-[11px] font-mono text-[#16823B] mt-0.5">{card.target}</p>
                  <p className="text-xs text-[#5F6B63] mt-1.5 leading-relaxed">
                    {card.description}
                  </p>
                </div>

                {/* Dropzone Button */}
                <input
                  ref={(el) => {
                    inputRefs.current[id] = el;
                  }}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={(e) => handleFileChange(card.key, e)}
                />
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => inputRefs.current[id]?.click()}
                  className={`w-full border-2 border-dashed rounded-xl p-5 flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    isProcessing
                      ? "border-[#CBE0D1] bg-[#F8FAF9] cursor-wait"
                      : "border-[#DDE5DF] bg-[#F8FAF9] hover:border-[#16823B] hover:bg-[#EAF3EC]/50"
                  }`}
                >
                  {isProcessing ? (
                    <RefreshCw className="w-6 h-6 text-[#16823B] animate-spin" />
                  ) : (
                    <UploadCloud className="w-6 h-6 text-[#16823B]" />
                  )}
                  <span className="text-xs font-bold text-[#17231B]">
                    {isProcessing ? "Memproses Berkas..." : "Klik untuk Pilih File Excel"}
                  </span>
                  <span className="text-[10px] text-[#89938D]">
                    Format: .xlsx, .xls, .csv (maks. 50 MB)
                  </span>
                </button>

                {/* Progress / Status Box */}
                {progress && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span className="truncate max-w-[75%] text-[#17231B]">
                        {progress.fileName}
                      </span>
                      <span
                        className={
                          progress.status === "error" ? "text-rose-600" : "text-[#16823B]"
                        }
                      >
                        {progress.progressPercentage}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-[#EAEFEB] rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          progress.status === "error" ? "bg-rose-500" : "bg-[#16823B]"
                        }`}
                        style={{ width: `${progress.progressPercentage}%` }}
                      />
                    </div>
                    <div
                      className={`p-2.5 rounded-xl border text-[11px] flex items-start gap-2 ${
                        progress.status === "error"
                          ? "bg-rose-50 border-rose-200 text-rose-700"
                          : progress.status === "success"
                          ? "bg-[#EAF3EC] border-[#CBE0D1] text-[#16823B]"
                          : "bg-slate-50 border-slate-200 text-[#5F6B63]"
                      }`}
                    >
                      {progress.status === "error" ? (
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                      )}
                      <span>{progress.message}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Card Footer Actions */}
              <div className="pt-3 border-t border-[#EAEFEB] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => nurseryAdminService.downloadTemplate(scope, card.key)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#DDE5DF] bg-[#F8FAF9] hover:bg-[#EEF4F0] text-[#2C3830] text-xs font-bold transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#16823B]" />
                  <span>Template</span>
                </button>

                <button
                  type="button"
                  onClick={() => setResetTarget({ key: card.key, label: card.title })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Reset Confirmation Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white border border-[#DDE5DF] rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-[#17231B]">
                  Konfirmasi Reset Data
                </h3>
                <p className="text-xs text-[#5F6B63]">
                  Tindakan ini akan mengosongkan tabel target secara permanen.
                </p>
              </div>
            </div>

            <p className="text-xs text-[#2C3830] bg-[#F8FAF9] border border-[#DDE5DF] rounded-xl p-3">
              Anda yakin ingin menghapus seluruh baris pada{" "}
              <strong>{resetTarget.label}</strong> ({scope.toUpperCase()} Nursery)?
            </p>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={resetting}
                onClick={() => setResetTarget(null)}
                className="px-4 py-2 rounded-xl border border-[#DDE5DF] bg-white hover:bg-[#F8FAF9] text-xs font-bold text-[#5F6B63] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={resetting}
                onClick={handleConfirmReset}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {resetting ? "Mengosongkan..." : "Ya, Kosongkan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
