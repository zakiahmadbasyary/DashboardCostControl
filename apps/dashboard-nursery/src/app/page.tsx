"use client";

import React from "react";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import { getDashboardNavConfig } from "@dashboard/shared-ui";
import { Wrench, AlertTriangle, LayoutGrid, LineChart } from "lucide-react";

export default function DashboardNurseryPage() {
  const { portalUrl, wipAccUrl } = getDashboardNavConfig();

  return (
    <div className="min-h-screen bg-[#F7F9F7] text-[#17231B] flex flex-col font-sans selection:bg-[#16823B] selection:text-white">
      {/* 1. Left Mini-Sidebar (w-16) & Top Navbar Khusus Divisi Bibit */}
      <DashboardHeader />

      {/* 2. Main Content Area (offset md:ml-16 untuk mini-sidebar) */}
      <main className="flex-1 w-full md:w-[calc(100%-4rem)] md:ml-16 px-4 sm:px-6 lg:px-8 py-12 sm:py-20 flex flex-col items-center justify-center text-center">
        <div className="max-w-2xl mx-auto">
          {/* Animated Construction Badge & Icon */}
          <div className="relative mb-6 inline-block">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-amber-50 border-2 border-amber-200 text-amber-600 flex items-center justify-center shadow-md relative z-10 mx-auto">
              <Wrench className="w-10 h-10 sm:w-12 sm:h-12 animate-pulse text-amber-600" />
            </div>
            <div className="absolute -inset-2 bg-amber-400/20 rounded-full blur-xl -z-10" />
          </div>

          {/* Status Badge */}
          <div className="mb-4">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-100/80 border border-amber-300 text-amber-800 text-xs font-bold shadow-2xs">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              <span>Status: Dalam Tahap Pembuatan</span>
            </span>
          </div>

          {/* Heading & Subtitle */}
          <h1 className="text-2xl sm:text-4xl font-extrabold text-[#17231B] tracking-tight mb-3">
            Dashboard Nursery Belum Dapat Dibuka
          </h1>
          <p className="text-[#5F6B63] text-sm sm:text-base leading-relaxed max-w-xl mx-auto mb-8">
            Modul <strong className="text-[#17231B] font-semibold">Nursery (WIP &amp; HPP Nursery Bibit)</strong>{" "}
            saat ini masih dalam tahap pembuatan dan penyusunan data oleh tim pengembang GGF. Silakan kembali ke Portal Utama atau buka modul yang sudah aktif.
          </p>

          {/* Navigation Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full max-w-md mx-auto">
            <a
              href={portalUrl}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#16823B] hover:bg-[#126B30] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all shadow-md hover:shadow-lg"
            >
              <LayoutGrid className="w-4 h-4" />
              <span>Kembali ke Portal Utama</span>
            </a>

            <a
              href={wipAccUrl}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-white border border-[#16823B] text-[#16823B] hover:bg-[#F4F9F5] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all shadow-xs"
            >
              <LineChart className="w-4 h-4" />
              <span>Buka Dashboard WIP (Aktif)</span>
            </a>
          </div>
        </div>
      </main>

      {/* 3. Footer (offset md:ml-16) */}
      <footer className="w-full md:w-[calc(100%-4rem)] md:ml-16 border-t border-[#DDE5DF] bg-white py-5 text-center text-xs text-[#5F6B63]">
        © 2026 Great Giant Foods — Dashboard Nursery Workspace
      </footer>
    </div>
  );
}
