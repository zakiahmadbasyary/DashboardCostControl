"use client";

import React, { useState, useRef } from "react";
import { MonthlyCumulativePoint } from "@/types/dashboard";
import { TrendingUp } from "lucide-react";

interface MonthlyCumulativeChartProps {
  lokasi?: string | null;
  umur?: number | null;
  wilayah?: string | null;
  data: MonthlyCumulativePoint[];
  loading?: boolean;
}

interface TooltipState {
  item: MonthlyCumulativePoint;
  x: number;
  y: number;
}

const formatJutaLabel = (val: number): string => {
  if (!val || val <= 0) return "0";
  return val.toLocaleString("id-ID", { maximumFractionDigits: 1 });
};

export default function MonthlyCumulativeChart({
  lokasi,
  umur,
  wilayah,
  data,
  loading,
}: MonthlyCumulativeChartProps) {
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const showTooltip = (
    item: MonthlyCumulativePoint,
    e: React.MouseEvent<HTMLDivElement>
  ) => {
    setHoveredMonth(item.monthKey);
    if (!cardRef.current) return;
    const cardRect = cardRef.current.getBoundingClientRect();
    const targetRect = e.currentTarget.getBoundingClientRect();
    const centerX = targetRect.left - cardRect.left + targetRect.width / 2;
    const topY = targetRect.top - cardRect.top;

    setTooltip({ item, x: centerX, y: topY });
  };

  const hideTooltip = () => {
    setHoveredMonth(null);
    setTooltip(null);
  };

  const getTooltipStyle = (x: number, y: number) => {
    const cardWidth = cardRef.current?.clientWidth || 600;
    const tooltipWidth = 235;
    const halfWidth = tooltipWidth / 2;
    const padding = 14;

    let clampedX = x;
    let arrowOffset = 0;

    if (x - halfWidth < padding) {
      clampedX = halfWidth + padding;
      arrowOffset = x - clampedX;
    } else if (x + halfWidth > cardWidth - padding) {
      clampedX = cardWidth - halfWidth - padding;
      arrowOffset = x - clampedX;
    }

    return {
      left: `${clampedX}px`,
      top: `${Math.max(y - 10, 10)}px`,
      arrowOffset,
    };
  };

  if (loading) {
    return (
      <div className="bg-white border border-[#DDE5DF] rounded-2xl p-6 shadow-xs h-[420px] flex flex-col justify-center items-center">
        <div className="w-8 h-8 border-3 border-[#16823B] border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs font-semibold text-[#5F6B63]">
          Memuat grafik kenaikan kumulatif bulanan...
        </p>
      </div>
    );
  }

  const maxCumulativeJuta =
    Math.max(...data.map((d) => d.cumulativeCostHaJuta), 1) * 1.22;

  return (
    <div
      ref={cardRef}
      onMouseLeave={hideTooltip}
      className="relative bg-white border border-[#DDE5DF] rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-5"
    >
      {/* Card Header */}
      <div className="flex flex-wrap items-start justify-between gap-2 pb-3.5 border-b border-[#DDE5DF]">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-[#16823B]/10 text-[#16823B] shrink-0">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm sm:text-base text-[#17231B]">
              Kenaikan Cost Kumulatif per Bulan
            </h3>
            <p className="text-xs text-[#5F6B63]">
              Akumulasi kenaikan cost per Ha (Juta Rp) dari bulan ke bulan untuk lokasi terpilih.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-xl bg-[#F8FAF9] border border-[#DDE5DF] text-[#2C3830]">
            Juta Rp / Ha
          </span>
          {lokasi ? (
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#EAF3EC] border border-[#CBE0D1] text-[#16823B]">
              {lokasi}
              {wilayah ? ` • ${wilayah}` : ""}
              {umur !== null && umur !== undefined ? ` • Umur ${umur} Bln` : ""}
            </span>
          ) : (
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#F8FAF9] border border-[#DDE5DF] text-[#89938D]">
              Belum ada lokasi dipilih
            </span>
          )}
        </div>
      </div>

      {!lokasi || data.length === 0 ? (
        <div className="h-[290px] w-full flex flex-col items-center justify-center rounded-xl border border-dashed border-[#DDE5DF] bg-[#F8FAF9] text-center px-4">
          <TrendingUp className="w-8 h-8 text-[#89938D] mb-2" />
          <p className="text-xs font-bold text-[#17231B]">
            {lokasi
              ? `Belum ada riwayat bulanan untuk lokasi ${lokasi}`
              : "Pilih lokasi pada grafik Trend Cost per Lokasi"}
          </p>
          <p className="text-[11px] text-[#5F6B63] mt-1">
            Data kenaikan bulanan diambil otomatis dari History Aktivitas per tanggal realisasi.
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
                const isHovered = hoveredMonth === item.monthKey;
                const heightPct =
                  item.cumulativeCostHaJuta > 0
                    ? Math.max((item.cumulativeCostHaJuta / maxCumulativeJuta) * 100, 3)
                    : 0;

                return (
                  <div
                    key={item.monthKey}
                    onMouseEnter={(e) => showTooltip(item, e)}
                    onMouseLeave={hideTooltip}
                    className={`flex flex-col items-center transition-all rounded-t-lg pt-1 ${
                      isHovered ? "bg-[#F8FAF9]" : ""
                    }`}
                  >
                    {/* Area Batang Tunggal (Tinggi Tetap 240px seperti OPEX) */}
                    <div className="h-[240px] w-full flex flex-col items-center justify-end px-1">
                      <span className="font-mono text-[10px] sm:text-[11px] font-semibold text-[#17231B] tracking-tight select-none mb-1">
                        {formatJutaLabel(item.cumulativeCostHaJuta)}
                      </span>
                      <div
                        style={{ height: `${heightPct}%` }}
                        className={`w-[72%] max-w-[68px] min-w-[28px] transition-all duration-300 ${
                          isHovered ? "bg-[#126B30]" : "bg-[#16823B]"
                        }`}
                      />
                    </div>

                    {/* Garis Dasar Hitam Solid */}
                    <div className="w-full border-b-2 border-[#17231B]" />

                    {/* Label Bulan di Bawah Garis */}
                    <div className="pt-2 pb-1 text-center w-full px-1">
                      <span
                        className={`text-[10px] sm:text-xs block select-none truncate ${
                          isHovered
                            ? "font-bold text-[#16823B]"
                            : "font-semibold text-[#5F6B63]"
                        }`}
                      >
                        {item.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Floating Tooltip */}
      {tooltip &&
        (() => {
          const { left, top, arrowOffset } = getTooltipStyle(tooltip.x, tooltip.y);
          const item = tooltip.item;

          return (
            <div
              style={{ left, top }}
              className="absolute -translate-x-1/2 -translate-y-full z-50 pointer-events-none transition-all duration-150 bg-white border border-[#DDE5DF] rounded-xl p-3.5 shadow-xl text-xs min-w-[230px]"
            >
              <div className="font-bold text-[#17231B] pb-2 mb-2 border-b border-[#DDE5DF] flex items-center justify-between">
                <span>Periode Bulan:</span>
                <strong className="text-[#16823B] font-extrabold">{item.label}</strong>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#5F6B63]">Kumulatif / Ha:</span>
                  <span className="font-mono font-extrabold text-[#16823B]">
                    {item.cumulativeCostHaJuta.toLocaleString("id-ID")} Juta
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#5F6B63]">Detail Kumulatif:</span>
                  <span className="font-mono text-[#17231B] font-semibold">
                    Rp {item.cumulativeCostHa.toLocaleString("id-ID")}
                  </span>
                </div>
                <div className="pt-1.5 border-t border-[#EAEFEB] flex items-center justify-between gap-3">
                  <span className="text-[#5F6B63]">Tambahan Bulan Ini:</span>
                  <span className="font-mono text-[#16823B] font-bold">
                    +Rp {item.monthlyCostHa.toLocaleString("id-ID")}/Ha
                  </span>
                </div>
              </div>

              <div
                style={{ left: `calc(50% + ${arrowOffset}px)` }}
                className="absolute top-full -mt-1 -translate-x-1/2 w-2.5 h-2.5 bg-white border-b border-r border-[#DDE5DF] rotate-45"
              />
            </div>
          );
        })()}
    </div>
  );
}
