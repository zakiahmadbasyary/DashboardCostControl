"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import DashboardHeader, { NurserySubMenu } from "@/components/dashboard/DashboardHeader";

const WipNurseryView = dynamic(() => import("@/components/wip/WipNurseryView"), {
  loading: () => (
    <div className="py-20 text-center text-xs font-semibold text-[#5F6B63]">
      Memuat Dashboard WIP Nursery...
    </div>
  ),
});

const HppNurseryView = dynamic(() => import("@/components/hpp/HppNurseryView"), {
  loading: () => (
    <div className="py-20 text-center text-xs font-semibold text-[#5F6B63]">
      Memuat Dashboard HPP Nursery...
    </div>
  ),
});

export default function DashboardNurseryPage() {
  const [activeTab, setActiveTab] = useState<NurserySubMenu>("wip");

  return (
    <div className="min-h-screen bg-[#F7F9F7] text-[#17231B] flex flex-col font-sans selection:bg-[#16823B] selection:text-white">
      {/* Header + Left Mini-Sidebar (w-16) + Sticky Pill Bar (WIP Nursery | HPP Nursery) */}
      <DashboardHeader activeSection={activeTab} onSelectSection={setActiveTab} />

      {/* Main Content Container */}
      <main className="flex-1 w-full md:w-[calc(100%-4rem)] md:ml-16 px-4 sm:px-6 lg:px-8 py-6 flex flex-col">
        {activeTab === "wip" ? <WipNurseryView /> : <HppNurseryView />}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#DDE5DF] bg-white py-6 text-center text-xs text-[#5F6B63] mt-12">
        <div className="w-full md:w-[calc(100%-4rem)] md:ml-16 px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>© 2026 Great Giant Foods (GGF).</span>
          <span className="font-semibold text-[#16823B]">
            Dashboard Bibit Nursery (WIP &amp; HPP) • PostgreSQL &amp; Prisma Engine
          </span>
        </div>
      </footer>
    </div>
  );
}
