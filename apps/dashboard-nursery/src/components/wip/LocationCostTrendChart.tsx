"use client";

import React, { useState, useRef } from "react";
import { LocationTrendPoint } from "@/types/dashboard";
import { BarChart3 } from "lucide-react";

interface LocationCostTrendChartProps {
  data: LocationTrendPoint[];
  selectedLokasi?: string | null;
  onSelectLokasi?: (item: LocationTrendPoint) => void;
  loading?: boolean;
}

interface TooltipState {
  item: LocationTrendPoint;
  colCenter: number;
  barHalfW: number;
  barAreaTop: number;
}

const formatJutaLabel = (val: number): string => {
  if (!val || val <= 0) return "0";
  return val.toLocaleString("id-ID", { maximumFractionDigits: 1 });
};

export default function LocationCostTrendChart({
  data,
  selectedLokasi,
  onSelectLokasi,
  loading,
}: LocationCostTrendChartProps) {
  const [hoveredLokasi, setHoveredLokasi] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const showTooltip = (
    item: LocationTrendPoint,
    e: React.MouseEvent<HTMLDivElement>
  ) => {
    setHoveredLokasi(item.lokasi);
    if (!cardRef.current) return;
    const cardRect = cardRef.current.getBoundingClientRect();
    const targetRect = e.currentTarget.getBoundingClientRect();
    const colCenter = targetRect.left - cardRect.left + targetRect.width / 2;
    const barHalfW = Math.min(targetRect.width * 0.72, 68) / 2;
    const barAreaTop = targetRect.top - cardRect.top;

    setTooltip({ item, colCenter, barHalfW, barAreaTop });
  };

  const hideTooltip = () => {
    setHoveredLokasi(null);
    setTooltip(null);
  };

  const getTooltipStyle = (colCenter: number, barHalfW: number, barAreaTop: number) => {
    const cardWidth = cardRef.current?.clientWidth || 600;
    const cardHeight = cardRef.current?.clientHeight || 410;
    const tooltipWidth = 230;
    const tooltipHeight = 168;
    const gap = 10;
    const padding = 12;

    const rightCandidate = colCenter + barHalfW + gap;
    const leftCandidate = colCenter - barHalfW - gap - tooltipWidth;

    let left = rightCandidate;
    let side: "right" | "left" = "right";

    if (rightCandidate + tooltipWidth > cardWidth - padding) {
      if (leftCandidate >= padding) {
        left = leftCandidate;
        side = "left";
      } else {
        left = Math.max(padding, cardWidth - tooltipWidth - padding);
      }
    }

    const minTop = Math.max(82, barAreaTop + 8);
    const maxTop = Math.max(minTop, cardHeight - tooltipHeight - 16);
    const top = Math.min(barAreaTop + 44, maxTop);

    return { left: `${left}px`, top: `${top}px`, side };
  };

  if (loading) {
    return (
      <div className="bg-white border border-[#DDE5DF] rounded-2xl p-6 shadow-xs h-[420px] flex flex-col justify-center items-center">
        <div className="w-8 h-8 border-3 border-[#16823B] border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs font-semibold text-[#5F6B63]">
          Memuat grafik cost per lokasi...
        </p>
      </div>
    );
  }

  const maxCostHaJuta = Math.max(...data.map((d) => d.costHaJuta), 1) * 1.22;

  return (
    <div
      ref={cardRef}
      onMouseLeave={hideTooltip}
      className="relative bg-white border border-[#DDE5DF] rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-5"
    >
      {/* Card Header */}
      <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 pb-3.5 border-b border-[#DDE5DF]">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="p-2 rounded-lg bg-[#16823B]/10 text-[#16823B] shrink-0">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-sm sm:text-base text-[#17231B] truncate">
              Trend Cost per Lokasi (Umur Saat Ini)
            </h3>
            <p className="text-xs text-[#5F6B63] truncate">
              Cost per Ha (Juta Rp) setiap lokasi pada umur berjalannya. Klik bar untuk pilih lokasi.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 flex-nowrap">
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-xl bg-[#F8FAF9] border border-[#DDE5DF] text-[#2C3830] whitespace-nowrap">
            Juta Rp / Ha
          </span>
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#EAF3EC] border border-[#CBE0D1] text-[#16823B] whitespace-nowrap">
            {data.length} Lokasi
          </span>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="h-[290px] w-full flex flex-col items-center justify-center rounded-xl border border-dashed border-[#DDE5DF] bg-[#F8FAF9] text-center px-4">
          <BarChart3 className="w-8 h-8 text-[#89938D] mb-2" />
          <p className="text-xs font-bold text-[#17231B]">Belum ada data cost per lokasi</p>
          <p className="text-[11px] text-[#5F6B63] mt-1">
            Unggah MasterSheet &amp; Data Lokasi WIP melalui Admin Panel untuk menampilkan grafik.
          </p>
        </div>
      ) : (
        <div
          onScroll={hideTooltip}
          className="w-full overflow-x-auto sm:overflow-x-visible pb-1 sm:pb-0"
        >
          <div className="relative min-w-[440px] sm:min-w-0 w-full">
            {/* Horizontal Dashed Grid Lines */}
            <div className="absolute inset-0 top-6 bottom-9 pointer-events-none flex flex-col justify-between">
              <div className="border-b border-dashed border-[#EAEFEF] w-full" />
              <div className="border-b border-dashed border-[#EAEFEF] w-full" />
              <div className="border-b border-dashed border-[#EAEFEF] w-full" />
              <div className="border-b border-dashed border-[#EAEFEF] w-full" />
            </div>

            {/* Columns */}
            <div
              style={{
                gridTemplateColumns: `repeat(${data.length}, minmax(52px, 1fr))`,
              }}
              className="grid gap-1.5 sm:gap-2.5 relative z-10 w-full"
            >
              {data.map((item) => {
                const isSelected = Boolean(
                  selectedLokasi &&
                    item.lokasi.toLowerCase() === selectedLokasi.toLowerCase()
                );
                const isHovered =
                  hoveredLokasi?.toLowerCase() === item.lokasi.toLowerCase();
                const heightPct =
                  item.costHaJuta > 0
                    ? Math.max((item.costHaJuta / maxCostHaJuta) * 100, 3)
                    : 0;

                return (
                  <div
                    key={item.lokasi}
                    onClick={() => onSelectLokasi?.(item)}
                    onMouseEnter={(e) => showTooltip(item, e)}
                    onMouseLeave={hideTooltip}
                    className={`flex flex-col items-center cursor-pointer transition-all rounded-t-lg pt-1 ${
                      isSelected
                        ? "bg-[#EAF3EC]/70 ring-2 ring-[#16823B]/35"
                        : isHovered
                        ? "bg-[#F8FAF9]"
                        : ""
                    }`}
                  >
                    {/* Area Batang Tunggal (Tinggi Tetap 240px seperti OPEX) */}
                    <div className="h-[240px] w-full flex flex-col items-center justify-end px-1">
                      <span className="font-mono text-[10px] sm:text-[11px] font-semibold text-[#17231B] tracking-tight select-none mb-1">
                        {formatJutaLabel(item.costHaJuta)}
                      </span>
                      <div
                        style={{ height: `${heightPct}%` }}
                        className={`w-[72%] max-w-[68px] min-w-[28px] transition-all duration-300 ${
                          isSelected
                            ? "bg-[#16823B]"
                            : isHovered
                            ? "bg-[#6EC552]"
                            : "bg-[#8CD16B]"
                        }`}
                      />
                    </div>

                    {/* Garis Dasar Hitam Solid */}
                    <div className="w-full border-b-2 border-[#17231B]" />

                    {/* Label Lokasi di Bawah Garis */}
                    <div className="pt-2 pb-1 text-center w-full px-1">
                      <span
                        className={`text-[10px] sm:text-xs block select-none truncate ${
                          isSelected
                            ? "font-extrabold text-[#16823B]"
                            : "font-semibold text-[#5F6B63]"
                        }`}
                      >
                        {item.lokasi}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Floating Tooltip (di samping bar, tetap di dalam card agar tidak tertutup Filter Utama) */}
      {tooltip &&
        (() => {
          const { left, top, side } = getTooltipStyle(
            tooltip.colCenter,
            tooltip.barHalfW,
            tooltip.barAreaTop
          );
          const item = tooltip.item;

          return (
            <div
              style={{ left, top }}
              className="absolute z-50 pointer-events-none transition-all duration-150 bg-white border border-[#DDE5DF] rounded-xl p-3.5 shadow-xl text-xs w-[230px]"
            >
              <div className="font-bold text-[#17231B] pb-2 mb-2 border-b border-[#DDE5DF] flex items-center justify-between gap-2">
                <span>
                  Lokasi:{" "}
                  <strong className="text-[#16823B] font-extrabold">{item.lokasi}</strong>
                </span>
                <span className="text-[10px] bg-[#EAF3EC] text-[#16823B] border border-[#CBE0D1] px-2 py-0.5 rounded-full font-bold">
                  Umur {item.umur} Bln
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#5F6B63]">Wilayah / Luas:</span>
                  <span className="font-semibold text-[#17231B]">
                    {item.wilayah || "-"} • {item.luas.toLocaleString("id-ID")} Ha
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#5F6B63]">Cost / Ha:</span>
                  <span className="font-mono font-extrabold text-[#16823B]">
                    {item.costHaJuta.toLocaleString("id-ID")} Juta
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#5F6B63]">Detail Rp / Ha:</span>
                  <span className="font-mono text-[#17231B] font-semibold">
                    Rp {item.costHa.toLocaleString("id-ID")}
                  </span>
                </div>
              </div>

              <div className="mt-2 pt-2 border-t border-[#EAEFEB] text-[10px] text-[#16823B] font-semibold text-center">
                Klik bar untuk lihat detail lokasi
              </div>

              <div
                className={`hidden sm:block absolute top-10 w-2.5 h-2.5 bg-white rotate-45 ${
                  side === "right"
                    ? "-left-1.5 border-b border-l border-[#DDE5DF]"
                    : "-right-1.5 border-t border-r border-[#DDE5DF]"
                }`}
              />
            </div>
          );
        })()}
    </div>
  );
}
