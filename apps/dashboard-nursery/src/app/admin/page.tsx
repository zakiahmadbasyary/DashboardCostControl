"use client";

import Link from "next/link";
import {
  Wrench,
  ShieldCheck,
  LayoutDashboard,
  ArrowLeft,
  AlertTriangle,
  Leaf,
} from "lucide-react";

export default function AdminNurseryPage() {
  const adminBaseUrl = process.env.NEXT_PUBLIC_ADMIN_URL || "http://localhost:3005";

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="bg-white border border-[#DDE5DF] border-l-4 border-l-[#16823B] rounded-2xl p-6 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#EAF3EC] border border-[#CBE0D1] text-[#16823B] flex items-center justify-center shrink-0">
            <Leaf className="w-6 h-6" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-100 border border-amber-200 text-amber-800 text-[11px] font-bold mb-1.5">
              <AlertTriangle className="w-3 h-3 text-amber-600" />
              <span>Tahap Pembuatan</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#17231B] tracking-tight">
              Panel Admin — Bibit Nursery
            </h1>
            <p className="text-xs sm:text-sm text-[#5F6B63] mt-1">
              Menghitung biaya WIP dan HPP penanaman bibit nursery untuk perbanyakan kembali menjadi
              stok bibit.
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#EAF3EC] border border-[#CBE0D1] text-[#16823B] text-xs font-bold shrink-0">
          <ShieldCheck className="w-4 h-4" />
          <span>SSO Terintegrasi</span>
        </div>
      </div>

      {/* Main Placeholder Card */}
      <div className="bg-white border border-[#DDE5DF] rounded-2xl p-8 sm:p-12 shadow-2xs text-center space-y-6">
        <div className="relative inline-block">
          <div className="w-20 h-20 rounded-3xl bg-amber-50 border-2 border-amber-200 text-amber-600 flex items-center justify-center shadow-sm mx-auto">
            <Wrench className="w-10 h-10 animate-pulse text-amber-600" />
          </div>
        </div>

        <div className="max-w-xl mx-auto space-y-2.5">
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#17231B]">
            Modul Admin Nursery Sedang Dalam Tahap Pembuatan
          </h2>
          <p className="text-xs sm:text-sm text-[#5F6B63] leading-relaxed">
            Jalur autentikasi dan keamanan SSO Admin Pusat (kode modul{" "}
            <code className="px-1.5 py-0.5 rounded bg-[#F8FAF9] border border-[#DDE5DF] font-mono text-[#17231B]">
              bibit_nursery
            </code>
            ) sudah aktif. Fitur unggah data Excel, pengelolaan database WIP &amp; HPP Nursery, dan
            preview data akan ditambahkan pada tahap pengembangan berikutnya.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <a
            href={`${adminBaseUrl}/dashboard`}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#16823B] hover:bg-[#126B30] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all shadow-xs"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Admin Pusat</span>
          </a>

          <Link
            href="/"
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-[#DDE5DF] bg-[#F8FAF9] hover:bg-[#EEF4F0] text-[#17231B] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all"
          >
            <LayoutDashboard className="w-4 h-4 text-[#16823B]" />
            <span>Buka Dashboard Publik Nursery</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
