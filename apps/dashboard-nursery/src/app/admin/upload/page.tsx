"use client";

import { useRef, useState } from "react";
import {
  nurseryAdminService,
  NurseryScope,
  UploadProgress,
} from "@/services/nurseryAdminService";
import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Info,
  RotateCcw,
  Trash2,
  Download,
} from "lucide-react";

interface UploadCardMeta {
  key: string;
  step: number;
  title: string;
  desc: string;
  sampleFile: string;
}

const WIP_CARDS: UploadCardMeta[] = [
  {
    key: "mastersheet",
    step: 1,
    title: "MasterSheet",
    desc: "Upload data master lokasi, wilayah, luas, kode bibit, jenis, dan kelas bibit Nursery.",
    sampleFile: "mastersheet.xlsx",
  },
  {
    key: "sbt",
    step: 2,
    title: "Data SBT",
    desc: "Upload acuan Standar Biaya Tanaman (SBT) per kelompok aktivitas Nursery.",
    sampleFile: "DataSBT.xlsx",
  },
  {
    key: "lokasi",
    step: 3,
    title: "Data Lokasi",
    desc: "Upload detail lokasi, cost per Ha, umur tanaman, pupuk, dan kode SBT.",
    sampleFile: "DataLokasi.xlsx",
  },
  {
    key: "aktivitas",
    step: 4,
    title: "Data Aktivitas",
    desc: "Upload rincian pekerjaan aktivitas lapangan dan biaya operasional Nursery.",
    sampleFile: "DataAktivitas.xlsx",
  },
  {
    key: "history_aktivitas",
    step: 5,
    title: "History Aktivitas",
    desc: "Upload jurnal transaksi harian aktivitas per tanggal realisasi dan lokasi.",
    sampleFile: "historyAktivitas.xlsx",
  },
  {
    key: "kelengkapan",
    step: 6,
    title: "Kelengkapan",
    desc: "Upload rincian alokasi sumber daya (tenaga kerja, bahan, dan alat) per transaksi.",
    sampleFile: "kelengkapan.xlsx",
  },
  {
    key: "akum_bahan",
    step: 7,
    title: "Akumulasi Bahan",
    desc: "Upload akumulasi pemakaian material dan bahan per blok lokasi Nursery.",
    sampleFile: "akumBahan.xlsx",
  },
];

const HPP_CARDS: UploadCardMeta[] = [
  {
    key: "mastersheet",
    step: 1,
    title: "MasterSheet",
    desc: "Upload data master lokasi, wilayah, jenis bibit, kelas bibit, dan siklus HPP Nursery.",
    sampleFile: "mastersheet_template.xlsx",
  },
  {
    key: "budget",
    step: 2,
    title: "Data Budget",
    desc: "Upload acuan budget per periode, group cost, dan status lokasi HPP Nursery.",
    sampleFile: "data_budget_template.xlsx",
  },
  {
    key: "lokasi",
    step: 3,
    title: "Data Lokasi HPP",
    desc: "Upload detail lokasi HPP, qty hasil, luas panen, luas aktif, dan total biaya.",
    sampleFile: "data_lokasi_template.xlsx",
  },
  {
    key: "aktivitas",
    step: 4,
    title: "Data Aktivitas HPP",
    desc: "Upload rincian pekerjaan aktivitas lapangan, tanggal, biaya, dan hasil HPP.",
    sampleFile: "data_aktivitas_template.xlsx",
  },
];

export default function AdminUploadPage() {
  const [scope, setScope] = useState<NurseryScope>("wip");
  const [progressState, setProgressState] = useState<Record<string, UploadProgress | null>>({});
  const [resetTarget, setResetTarget] = useState<{ key: string; label: string } | null>(null);
  const [resetting, setResetting] = useState(false);

  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const uploadCards = scope === "wip" ? WIP_CARDS : HPP_CARDS;
  const stateKey = (k: string) => `${scope}:${k}`;

  const handleFileChange = async (cardKey: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const id = stateKey(cardKey);
    await nurseryAdminService.uploadFile(scope, cardKey, file, (progress) => {
      setProgressState((prev) => ({ ...prev, [id]: progress }));
    });
    e.target.value = "";
  };

  const handleCardClick = (cardKey: string) => {
    const id = stateKey(cardKey);
    const currentProgress = progressState[id];
    const isUploading =
      currentProgress?.status === "uploading" || currentProgress?.status === "validating";
    if (isUploading) return;
    fileInputRefs.current[id]?.click();
  };

  const handleConfirmReset = async () => {
    if (!resetTarget) return;
    setResetting(true);
    try {
      const res = await nurseryAdminService.resetCategory(scope, resetTarget.key);
      if (resetTarget.key === "all") {
        const cleared: Record<string, UploadProgress | null> = {};
        for (const c of uploadCards) {
          cleared[stateKey(c.key)] = null;
        }
        cleared[stateKey(uploadCards[0].key)] = {
          fileName: "-",
          fileSize: 0,
          status: res.success ? "success" : "error",
          progressPercentage: 100,
          message: res.message,
        };
        setProgressState((prev) => ({ ...prev, ...cleared }));
      } else {
        setProgressState((prev) => ({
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
    } catch (err) {
      console.error("Error resetting data:", err);
    } finally {
      setResetting(false);
      setResetTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Pola B Scope Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#17231B]">
            Upload Data Sumber Excel — Bibit Nursery
          </h1>
          <p className="text-xs text-[#5F6B63] mt-1">
            {scope === "wip"
              ? "Unggah file Excel 7 Data Source WIP (MasterSheet, SBT, Lokasi, Aktivitas, History, Kelengkapan, dan Akumulasi Bahan) untuk memperbarui database PostgreSQL."
              : "Unggah file Excel 4 Data Source HPP (MasterSheet, Budget, Lokasi HPP, dan Aktivitas HPP) untuk memperbarui database PostgreSQL."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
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
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Reset Semua {scope.toUpperCase()}</span>
          </button>
        </div>
      </div>

      {/* Recommended Order Info Banner */}
      <div className="bg-[#16823B]/10 border border-[#16823B]/20 rounded-2xl p-4 flex items-start gap-3 text-xs text-[#17231B]">
        <Info className="w-5 h-5 text-[#16823B] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold text-[#16823B]">Urutan Unggah File yang Direkomendasikan:</p>
          {scope === "wip" ? (
            <>
              <p className="text-[#5F6B63]">
                1. <strong>MasterSheet</strong> (Master Lokasi) &rarr; 2. <strong>Data SBT</strong> (Acuan SBT) &rarr; 3. <strong>Data Lokasi</strong> &rarr; 4. <strong>Data Aktivitas</strong> &rarr; 5. <strong>History Aktivitas</strong> &rarr; 6. <strong>Kelengkapan</strong> &rarr; 7. <strong>Akumulasi Bahan</strong>.
              </p>
              <p className="text-[11px] text-[#5F6B63]">
                * Anda dapat mengunduh <strong>Template Excel</strong> pada setiap kartu di bawah, dan tersedia tombol <strong>Reset Data</strong> jika ingin mengosongkan tabel WIP tanpa memengaruhi tabel HPP.
              </p>
            </>
          ) : (
            <>
              <p className="text-[#5F6B63]">
                1. <strong>MasterSheet</strong> (Master Lokasi) &rarr; 2. <strong>Data Budget</strong> (Acuan Budget) &rarr; 3. <strong>Data Lokasi HPP</strong> &rarr; 4. <strong>Data Aktivitas HPP</strong>.
              </p>
              <p className="text-[11px] text-[#5F6B63]">
                * Sistem upload HPP menyinkronkan data per periode/siklus secara bersih tanpa memengaruhi tabel WIP Nursery.
              </p>
            </>
          )}
        </div>
      </div>

      {/* Grid of Upload Cards (Design sama persis dengan Dashboard WIP) */}
      <div
        className={`grid grid-cols-1 sm:grid-cols-2 ${
          scope === "wip" ? "lg:grid-cols-3 xl:grid-cols-4" : "lg:grid-cols-4"
        } gap-5`}
      >
        {uploadCards.map((card) => {
          const id = stateKey(card.key);
          const currentProgress = progressState[id];
          const isUploading =
            currentProgress?.status === "uploading" || currentProgress?.status === "validating";
          const isSuccess = currentProgress?.status === "success";
          const isError = currentProgress?.status === "error";

          return (
            <div
              key={id}
              className="bg-white border border-[#DDE5DF] rounded-2xl p-5 shadow-xs flex flex-col justify-between"
            >
              <div>
                {/* Card Title & Step */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-[#16823B]/10 text-[#16823B]">
                      <FileSpreadsheet className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-bold text-xs text-[#17231B]">{card.title}</h3>
                      <span className="text-[10px] text-[#89938D]">Format .xlsx, .xls, .csv</span>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[#F7F9F7] border border-[#DDE5DF] text-[10px] font-extrabold text-[#16823B]">
                    Langkah {card.step}
                  </span>
                </div>

                <p className="text-[11px] text-[#5F6B63] mb-4 min-h-[32px]">{card.desc}</p>

                {/* Hidden File Input */}
                <input
                  type="file"
                  ref={(el) => {
                    fileInputRefs.current[id] = el;
                  }}
                  accept=".xlsx,.xls,.csv"
                  onChange={(e) => handleFileChange(card.key, e)}
                  className="hidden"
                />

                {/* Dropzone Container */}
                <div
                  onClick={() => handleCardClick(card.key)}
                  className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${
                    isUploading
                      ? "border-amber-400 bg-amber-50/50 cursor-wait"
                      : isSuccess
                      ? "border-emerald-400 bg-emerald-50/40"
                      : isError
                      ? "border-rose-400 bg-rose-50/40"
                      : "border-[#DDE5DF] hover:border-[#16823B] bg-[#F7F9F7] hover:bg-[#16823B]/5"
                  }`}
                >
                  <UploadCloud className="w-7 h-7 text-[#16823B] mx-auto mb-1.5" />
                  <p className="text-xs font-bold text-[#17231B]">Pilih File Excel</p>
                  <p className="text-[10px] text-[#89938D] mt-0.5">Contoh: {card.sampleFile}</p>
                </div>
              </div>

              {/* Progress, Actions & Reset Button */}
              <div className="mt-4 pt-3 border-t border-[#DDE5DF] space-y-3">
                {currentProgress ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span
                        className="text-[#17231B] truncate max-w-[140px]"
                        title={currentProgress.fileName}
                      >
                        {currentProgress.fileName}
                      </span>
                      <span className="text-[#16823B]">{currentProgress.progressPercentage}%</span>
                    </div>

                    <div className="w-full bg-[#EAEFEF] h-1.5 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          isError
                            ? "bg-rose-600"
                            : isSuccess
                            ? "bg-emerald-600"
                            : "bg-[#16823B]"
                        }`}
                        style={{ width: `${currentProgress.progressPercentage}%` }}
                      />
                    </div>

                    <div className="text-[11px] text-[#5F6B63] flex items-start gap-1.5">
                      {isSuccess ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span className="text-emerald-700 font-medium">
                            {currentProgress.message}
                          </span>
                        </>
                      ) : isError ? (
                        <>
                          <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                          <span className="text-rose-700 font-medium">
                            {currentProgress.message}
                          </span>
                        </>
                      ) : (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 text-[#16823B] animate-spin shrink-0 mt-0.5" />
                          <span>{currentProgress.message}</span>
                        </>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-[11px] text-[#89938D]">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>Belum ada file yang diunggah</span>
                  </div>
                )}

                {/* Download Template Button */}
                <button
                  type="button"
                  onClick={() => nurseryAdminService.downloadTemplate(scope, card.key)}
                  className="w-full py-1.5 px-3 rounded-xl border border-[#16823B]/30 bg-[#16823B]/5 hover:bg-[#16823B]/10 text-[#16823B] text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh Template Excel</span>
                </button>

                {/* Card Bottom Actions: Upload & Reset Buttons */}
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#DDE5DF]/60">
                  <button
                    type="button"
                    onClick={() => handleCardClick(card.key)}
                    disabled={isUploading}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#16823B] hover:underline disabled:opacity-50 cursor-pointer"
                  >
                    <UploadCloud className="w-3.5 h-3.5" />
                    <span>Unggah File</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setResetTarget({ key: card.key, label: card.title })}
                    disabled={isUploading}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-800 hover:bg-rose-50 px-2 py-1 rounded-lg transition-colors cursor-pointer"
                    title="Kosongkan isi tabel di database"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset Data</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Confirmation Modal for Reset Data */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-[#DDE5DF] space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-2.5 rounded-xl bg-rose-100">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-[#17231B]">Konfirmasi Reset Data</h3>
                <p className="text-xs text-[#5F6B63]">
                  Tabel {resetTarget.label} ({scope.toUpperCase()})
                </p>
              </div>
            </div>

            <p className="text-xs text-[#5F6B63] leading-relaxed">
              Apakah Anda yakin ingin mengosongkan seluruh isi data pada{" "}
              <strong>{resetTarget.label}</strong> di database?
              <br />
              <br />
              <span className="text-emerald-700 font-semibold">
                &bull; Struktur kolom dan skema tabel tidak akan dihapus.
              </span>
              <br />
              <span className="text-rose-600 font-semibold">
                &bull; Semua baris data lama pada tabel ini akan terhapus bersih.
              </span>
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                disabled={resetting}
                className="px-4 py-2 rounded-xl border border-[#DDE5DF] text-xs font-semibold text-[#5F6B63] hover:bg-[#F7F9F7] cursor-pointer"
              >
                Batal
              </button>

              <button
                type="button"
                onClick={handleConfirmReset}
                disabled={resetting}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-xs active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                {resetting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Mengosongkan...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>Ya, Reset Data</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
