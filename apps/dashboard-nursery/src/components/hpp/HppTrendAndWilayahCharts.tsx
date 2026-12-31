"use client";

import React from "react";
import { TrendingUp, MapPin } from "lucide-react";
import { HppFilterState } from "./HppMainFilters";

export interface TrendPoint {
  month: number;
  label: string;
  cost: number;
  qty: number;
  luas: number;
  valRpKg: number;
  valRpHa: number;
}

export interface LokasiPoint {
  idMaster: string;
  lokasi: string;
  wilayah: string;
  cost: number;
  qty: number;
  luas: number;
  valRpKg: number;
  valRpHa: number;
}

interface HppTrendAndWilayahChartsProps {
  trendData: TrendPoint[];
  ytdPoint: TrendPoint | null;
  lokasiData: LokasiPoint[];
  selectedLokasiCode?: string | null;
  filters: HppFilterState;
  onSelectMonth?: (month: number) => void;
  onSelectLokasi?: (lokasiCode: string) => void;
  loading?: boolean;
}

export default function HppTrendAndWilayahCharts({
  trendData,
  ytdPoint,
  lokasiData,
  selectedLokasiCode,
  filters,
  onSelectMonth,
  onSelectLokasi,
  loading,
}: HppTrendAndWilayahChartsProps) {
  const isRpKg = filters.reportFilter === "rp_kg";
  const unitLabel = isRpKg ? "Rp/Kg" : "Rp/Ha";

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  const formatValNumber = (val: number) => {
    if (!val || val <= 0) return "-";
    if (isRpKg) {
      return new Intl.NumberFormat("id-ID", {
        maximumFractionDigits: 0,
      }).format(Math.round(val));
    } else {
      const valJuta = val / 1_000_000;
      return new Intl.NumberFormat("id-ID", {
        maximumFractionDigits: 1,
        minimumFractionDigits: 0,
      }).format(valJuta);
    }
  };

  // Calculate scaling max values for both bar charts
  const allTrendVals = [
    ...trendData.map((t) => (isRpKg ? t.valRpKg : t.valRpHa)),
    ytdPoint ? (isRpKg ? ytdPoint.valRpKg : ytdPoint.valRpHa) : 0,
  ];
  const maxTrendVal = Math.max(...allTrendVals, 10);

  const allLokasiVals = lokasiData.map((l) => (isRpKg ? l.valRpKg : l.valRpHa));
  const maxLokasiVal = Math.max(...allLokasiVals, 10);

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-[#DDE5DF] animate-pulse h-80"></div>
        <div className="bg-white p-6 rounded-2xl border border-[#DDE5DF] animate-pulse h-80"></div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* ----------------------------------------------------------------- */}
      {/* CHART 1 (LEFT): Trend HPP Storing (Vertical Bar Chart)            */}
      {/* ----------------------------------------------------------------- */}
      <div className="bg-white p-5 rounded-2xl border border-[#DDE5DF] shadow-sm shadow-[#16823B]/5 flex flex-col justify-between">
        <div>
          {/* Card Header Title */}
          <div className="flex items-center justify-between mb-4 border-b border-[#DDE5DF] pb-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-[#16823B]/10 text-[#16823B] shrink-0">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-[#17231B]">
                  Trend HPP Storing
                </h3>
                <p className="text-xs text-[#5F6B63]">
                  Rincian per bulan (Jan - Des) &amp; Akumulasi YTD ({unitLabel})
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-[#16823B] bg-[#16823B]/10 px-2.5 py-1 rounded-lg border border-[#16823B]/20">
              {unitLabel}
            </span>
          </div>

          {/* Vertical Bar Chart Container */}
          <div className="pt-2 w-full">
            <div className="w-full">
              {/* Bars Area */}
              <div className="flex items-end justify-between gap-0.5 sm:gap-1.5 h-48 pb-1 w-full">
                {trendData.map((item) => {
                  const val = isRpKg ? item.valRpKg : item.valRpHa;
                  const heightPercent = maxTrendVal > 0 ? (val / maxTrendVal) * 100 : 0;
                  const isSelected = filters.periodeFilter === item.month;

                  return (
                    <div
                      key={item.month}
                      onClick={() => onSelectMonth?.(item.month)}
                      className="flex-1 flex flex-col items-center group cursor-pointer min-w-0"
                      title={`${item.label}: ${formatCurrency(val)} (${unitLabel})`}
                    >
                      {/* Number value label on top of bar */}
                      <span
                        className={`text-[8px] min-[380px]:text-[9px] sm:text-[11px] font-mono mb-1 transition-all truncate tracking-tighter w-full text-center ${
                          isSelected
                            ? "text-[#16823B] font-bold scale-105"
                            : "text-[#17231B] font-semibold opacity-90 group-hover:opacity-100"
                        }`}
                      >
                        {formatValNumber(val)}
                      </span>

                      {/* Bar Track Container */}
                      <div className="w-full bg-[#F2F6F3] rounded-t-md h-36 flex items-end overflow-hidden p-0.5">
                        <div
                          className={`w-full rounded-t transition-all duration-300 ${
                            isSelected
                              ? "bg-[#FCE27A] ring-2 ring-[#E5C959] shadow-md"
                              : "bg-[#8CC63F] group-hover:bg-[#16823B]"
                          }`}
                          style={{ height: `${Math.max(heightPercent, val > 0 ? 5 : 0)}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}

                {/* YTD Bar Column */}
                {ytdPoint && (
                  <div
                    className="flex-1 flex flex-col items-center group cursor-pointer border-l border-dashed border-[#D5E1D8] pl-0.5 sm:pl-1.5 min-w-0"
                    title={`YTD Accumulation: ${formatCurrency(
                      isRpKg ? ytdPoint.valRpKg : ytdPoint.valRpHa
                    )} (${unitLabel})`}
                  >
                    <span className="text-[8px] min-[380px]:text-[9px] sm:text-[11px] font-mono font-bold text-[#16823B] mb-1 truncate tracking-tighter w-full text-center">
                      {formatValNumber(isRpKg ? ytdPoint.valRpKg : ytdPoint.valRpHa)}
                    </span>

                    <div className="w-full bg-emerald-50 rounded-t-md h-36 flex items-end overflow-hidden p-0.5 border border-emerald-200">
                      <div
                        className="w-full bg-[#8CC63F] hover:bg-[#16823B] rounded-t transition-all duration-300 shadow-xs"
                        style={{
                          height: `${Math.max(
                            maxTrendVal > 0
                              ? ((isRpKg ? ytdPoint.valRpKg : ytdPoint.valRpHa) / maxTrendVal) * 100
                              : 0,
                            5
                          )}%`,
                        }}
                      ></div>
                    </div>
                  </div>
                )}
              </div>

              {/* Solid Base Baseline */}
              <div className="w-full h-[2px] bg-[#17231B]/20 rounded-full"></div>

              {/* Month Labels Axis */}
              <div className="flex justify-between gap-0.5 sm:gap-1.5 mt-2 w-full">
                {trendData.map((item) => {
                  const isSelected = filters.periodeFilter === item.month;
                  return (
                    <span
                      key={item.month}
                      onClick={() => onSelectMonth?.(item.month)}
                      className={`flex-1 text-center text-[9px] sm:text-xs transition-colors truncate cursor-pointer ${
                        isSelected
                          ? "text-[#16823B] underline font-bold"
                          : "text-[#5F6B63] font-semibold hover:text-[#17231B]"
                      }`}
                    >
                      {item.label}
                    </span>
                  );
                })}
                {ytdPoint && (
                  <span className="flex-1 text-center text-[9px] sm:text-xs font-bold text-[#16823B] uppercase pl-0.5 sm:pl-1.5 truncate">
                    YTD
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Info */}
        <div className="mt-4 pt-3 border-t border-[#DDE5DF]/60 text-xs text-[#5F6B63] flex justify-between items-center">
          <span>Klik batang bulan untuk menyaring periode</span>
          <span className="font-semibold text-[#16823B]">Storing Trend</span>
        </div>
      </div>

      {/* ----------------------------------------------------------------- */}
      {/* CHART 2 (RIGHT): HPP Per Lokasi (Vertical Bar Chart)              */}
      {/* ----------------------------------------------------------------- */}
      <div className="bg-white p-5 rounded-2xl border border-[#DDE5DF] shadow-sm shadow-[#16823B]/5 flex flex-col justify-between">
        <div>
          {/* Card Header Title */}
          <div className="flex items-center justify-between gap-2 mb-4 border-b border-[#DDE5DF] pb-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2.5 rounded-xl bg-[#16823B]/10 text-[#16823B] shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-bold text-base text-[#17231B] truncate">
                  HPP Per Lokasi
                </h3>
                <p className="text-xs text-[#5F6B63] truncate">
                  Perbandingan HPP setiap lokasi pada periode terpilih ({unitLabel})
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-[#16823B] bg-[#16823B]/10 px-2.5 py-1 rounded-lg border border-[#16823B]/20 shrink-0 whitespace-nowrap">
              {lokasiData.length} Lokasi
            </span>
          </div>

          {lokasiData.length === 0 ? (
            <div className="h-56 flex flex-col items-center justify-center rounded-xl border border-dashed border-[#DDE5DF] bg-[#F8FAF9] text-center px-4">
              <MapPin className="w-7 h-7 text-[#89938D] mb-2" />
              <p className="text-xs font-bold text-[#17231B]">
                Belum ada data HPP lokasi pada periode terpilih
              </p>
              <p className="text-[11px] text-[#5F6B63] mt-1">
                Ubah filter bulan, tahun, atau wilayah untuk menampilkan perbandingan lokasi.
              </p>
            </div>
          ) : (
            <div className="pt-2 w-full">
              <div className="w-full">
                {/* Bars Area */}
                <div className="flex items-end justify-between gap-2 sm:gap-3 h-48 pb-1 w-full">
                  {lokasiData.map((item) => {
                    const val = isRpKg ? item.valRpKg : item.valRpHa;
                    const heightPercent = maxLokasiVal > 0 ? (val / maxLokasiVal) * 100 : 0;
                    const isSelected = selectedLokasiCode === item.idMaster;

                    return (
                      <div
                        key={item.idMaster}
                        onClick={() => onSelectLokasi?.(item.idMaster)}
                        className="flex-1 flex flex-col items-center group cursor-pointer min-w-0"
                        title={`Lokasi ${item.lokasi} (${item.wilayah}): ${formatCurrency(val)} (${unitLabel})`}
                      >
                        {/* Number value label on top of bar */}
                        <span
                          className={`text-[9px] sm:text-[11px] font-mono mb-1 transition-all truncate tracking-tighter w-full text-center ${
                            isSelected
                              ? "text-[#16823B] font-bold scale-105"
                              : "text-[#17231B] font-semibold opacity-90 group-hover:opacity-100"
                          }`}
                        >
                          {formatValNumber(val)}
                        </span>

                        {/* Bar Track Container */}
                        <div className="w-full max-w-[76px] bg-[#F2F6F3] rounded-t-md h-36 flex items-end overflow-hidden p-0.5">
                          <div
                            className={`w-full rounded-t transition-all duration-300 ${
                              isSelected
                                ? "bg-[#FCE27A] ring-2 ring-[#E5C959] shadow-md"
                                : "bg-[#16823B]/85 group-hover:bg-[#16823B]"
                            }`}
                            style={{
                              height: `${Math.max(heightPercent, val > 0 ? 5 : 0)}%`,
                            }}
                          ></div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Solid Base Baseline */}
                <div className="w-full h-[2px] bg-[#17231B]/20 rounded-full"></div>

                {/* Lokasi Labels Axis */}
                <div className="flex justify-between gap-2 sm:gap-3 mt-2 w-full">
                  {lokasiData.map((item) => {
                    const isSelected = selectedLokasiCode === item.idMaster;
                    return (
                      <span
                        key={item.idMaster}
                        onClick={() => onSelectLokasi?.(item.idMaster)}
                        className={`flex-1 text-center text-[10px] sm:text-xs transition-colors truncate cursor-pointer ${
                          isSelected
                            ? "text-[#16823B] underline font-bold"
                            : "text-[#5F6B63] font-semibold hover:text-[#17231B]"
                        }`}
                      >
                        {item.lokasi}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Info */}
        <div className="mt-4 pt-3 border-t border-[#DDE5DF]/60 text-xs text-[#5F6B63] flex justify-between items-center">
          <span>Klik batang lokasi untuk melihat detail biaya</span>
          <span className="font-semibold text-[#16823B]">Storing Location Summary</span>
        </div>
      </div>
    </div>
  );
}
