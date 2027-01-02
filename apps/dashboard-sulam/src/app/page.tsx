"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import { SulamSubMenu } from "@/components/sulam/SubMenuTabs";
import SulamMainFilters, { PgIndicatorKey } from "@/components/sulam/antar-pg/SulamMainFilters";
import PgComparisonChart from "@/components/sulam/antar-pg/PgComparisonChart";
import PgSummaryTable from "@/components/sulam/antar-pg/PgSummaryTable";
import WilayahMainFilters, { MONTH_OPTIONS } from "@/components/sulam/antar-wilayah/WilayahMainFilters";
import MonthlyMatrixSection from "@/components/sulam/antar-wilayah/MonthlyMatrixSection";
import MonthlyAnalysisSection from "@/components/sulam/antar-wilayah/MonthlyAnalysisSection";
import LocationDetailTable from "@/components/sulam/antar-wilayah/LocationDetailTable";
import LocationMonthlyChart from "@/components/sulam/antar-wilayah/LocationMonthlyChart";
import MandorAnalysisSection from "@/components/sulam/antar-wilayah/MandorAnalysisSection";

export default function DashboardSulamPage() {
  const [activeTab, setActiveTab] = useState<SulamSubMenu>("antar-pg");
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [availableYears, setAvailableYears] = useState<number[]>([new Date().getFullYear()]);

  // State Sub-menu 1 (Antar PG)
  const [selectedIndicator, setSelectedIndicator] = useState<PgIndicatorKey>("upahHa");
  const [selectedTablePg, setSelectedTablePg] = useState<string>("PG1");
  const [pgChartData, setPgChartData] = useState<any[]>([]);
  const [pgSummaryRows, setPgSummaryRows] = useState<any[]>([]);
  const [pgTableTotal, setPgTableTotal] = useState<any>(null);
  const [loadingPg, setLoadingPg] = useState<boolean>(true);

  // State Sub-menu 2 (Antar Wilayah PG1)
  const currentMonth = new Date().getMonth() + 1;
  const [selectedMonth, setSelectedMonth] = useState<number>(currentMonth);
  const [monthsWithData, setMonthsWithData] = useState<number[]>([]);
  const [wilayahData, setWilayahData] = useState<any>({
    bagian1: {
      regions: ["AW01", "AW02", "AW03", "AW04", "AW05", "AW06", "AW07"],
      tkChartData: [],
      tkMatrixRows: [],
      batangTkChartData: [],
      batangTkMatrixRows: [],
    },
    bagian2: {
      charts: [],
    },
    bagian3: {
      locations: [],
      totalCount: 0,
      page: 1,
      pageSize: 15,
      totalPages: 1,
      locationTotal: null,
    },
    monthName: MONTH_OPTIONS[currentMonth - 1]?.label || "Januari",
  });
  const [searchLocation, setSearchLocation] = useState<string>("");
  const [sortBy, setSortBy] = useState<string>("wilayah");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [loadingWilayah, setLoadingWilayah] = useState<boolean>(true);
  const [selectedLocation, setSelectedLocation] = useState<{ wilayah: string; lokasi: string } | null>(null);
  const manualMonthSelectedRef = useRef<boolean>(false);

  // Refs & State untuk Smooth Scroll interaktif setelah data berhasil dimuat
  const locationChartRef = useRef<HTMLDivElement>(null);
  const mandorSectionRef = useRef<HTMLDivElement>(null);
  const [pendingScrollTo, setPendingScrollTo] = useState<"chart" | "mandor" | null>(null);

  // Helper smooth scroll dengan memperhitungkan offset sticky header di atas
  const scrollToElement = useCallback((ref: React.RefObject<HTMLDivElement | null>) => {
    if (typeof window === "undefined" || !ref.current) return;
    const yOffset = -195; // offset ruang bebas di bawah header + pill bar + sticky filter
    const y = ref.current.getBoundingClientRect().top + (window.scrollY || window.pageYOffset || 0) + yOffset;
    window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
  }, []);

  // Jalankan smooth scroll HANYA KETIKA data sudah berhasil load (!loadingWilayah)
  useEffect(() => {
    if (!loadingWilayah && pendingScrollTo) {
      const timer = setTimeout(() => {
        if (pendingScrollTo === "chart") {
          scrollToElement(locationChartRef);
        } else if (pendingScrollTo === "mandor") {
          scrollToElement(mandorSectionRef);
        }
        setPendingScrollTo(null);
      }, 120);

      return () => clearTimeout(timer);
    }
  }, [loadingWilayah, pendingScrollTo, scrollToElement]);

  // Handler saat bulan dipilih dari Grafik Analisa Bulanan Lokasi
  const handleSelectMonthFromChart = (monthNumber: number) => {
    if (monthNumber === selectedMonth) {
      // Jika bulan sudah aktif & datanya sudah ada di memori, langsung scroll ke analisa mandor
      setTimeout(() => scrollToElement(mandorSectionRef), 80);
    } else {
      // Jika bulan baru, set pending scroll dan tunggu data selesai diload
      setPendingScrollTo("mandor");
      setSelectedMonth(monthNumber);
      setCurrentPage(1);
    }
  };

  // ==========================================
  // Fetcher Sub-menu 1: Antar PG
  // ==========================================
  const fetchPgData = useCallback(async () => {
    setLoadingPg(true);
    try {
      const res = await fetch(`/api/sulam/antar-pg?year=${selectedYear}&pg=${selectedTablePg}`);
      const data = await res.json();
      if (data.success) {
        if (data.availableYears && data.availableYears.length > 0) {
          setAvailableYears(data.availableYears);
          if (!data.availableYears.includes(selectedYear)) {
            setSelectedYear(data.availableYears[0]);
            return;
          }
        }
        setPgChartData(data.chartData || []);
        setPgSummaryRows(data.summaryTable || []);
        setPgTableTotal(data.tableTotal || null);
      }
    } catch (e) {
      console.error("Gagal memuat data Antar PG:", e);
    } finally {
      setLoadingPg(false);
    }
  }, [selectedYear, selectedTablePg]);

  // ==========================================
  // Fetcher Sub-menu 2: Antar Wilayah
  // ==========================================
  const fetchWilayahData = useCallback(async () => {
    setLoadingWilayah(true);
    try {
      const params = new URLSearchParams({
        year: String(selectedYear),
        month: String(selectedMonth),
        all: "true",
      });

      const res = await fetch(`/api/sulam/antar-wilayah?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        if (data.availableYears && data.availableYears.length > 0) {
          setAvailableYears(data.availableYears);
          if (!data.availableYears.includes(selectedYear)) {
            setSelectedYear(data.availableYears[0]);
            return;
          }
        }
        if (data.monthsWithData) {
          setMonthsWithData(data.monthsWithData);
          if (
            !manualMonthSelectedRef.current &&
            data.monthsWithData.length > 0 &&
            !data.monthsWithData.includes(selectedMonth)
          ) {
            setSelectedMonth(data.monthsWithData[0]);
            return;
          }
        }
        setWilayahData(data);
      }
    } catch (e) {
      console.error("Gagal memuat data Antar Wilayah:", e);
    } finally {
      setLoadingWilayah(false);
    }
  }, [selectedYear, selectedMonth]);

  // Effect saat Sub-menu atau Tahun berubah
  useEffect(() => {
    if (activeTab === "antar-pg") {
      fetchPgData();
    } else {
      fetchWilayahData();
    }
  }, [activeTab, selectedYear, fetchPgData, fetchWilayahData]);

  // Handler Sorting Tabel Lokasi
  const handleSortChange = (column: string) => {
    if (sortBy === column) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(column);
      setSortDir("asc");
    }
    setCurrentPage(1);
  };

  return (
    <div className="min-h-screen bg-[#F7F9F7] text-[#17231B] flex flex-col font-sans selection:bg-[#16823B] selection:text-white">
      {/* 1. Header with Left Mini-Sidebar (w-16) & Top Navbar with Sub-Menu (Antar PG & Antar Wilayah) */}
      <DashboardHeader
        activeSection={activeTab}
        onSelectSection={(section) => {
          setActiveTab(section);
          setCurrentPage(1);
        }}
      />

      {/* 2. Main Content Container (offset md:ml-16 to accommodate left mini-sidebar) */}
      <main className="flex-1 w-full md:w-[calc(100%-4rem)] md:ml-16 px-4 sm:px-6 lg:px-8 py-3.5 sm:py-4 flex flex-col gap-4">
        {/* ========================================================= */}
        {/* VIEW 1: Evaluasi Sulam Antar PG */}
        {/* ========================================================= */}
        {activeTab === "antar-pg" && (
          <div className="space-y-4">
            {/* ── STICKY / FREEZE MAIN FILTER SECTION (TEPAT DI BAWAH PILL BAR) ── */}
            <section className="sticky top-[110px] sm:top-[126px] z-20 bg-[#F7F9F7] py-1" suppressHydrationWarning>
              <SulamMainFilters
                selectedIndicator={selectedIndicator}
                onSelectIndicator={setSelectedIndicator}
                selectedYear={selectedYear}
                availableYears={availableYears}
                onYearChange={(year) => {
                  manualMonthSelectedRef.current = false;
                  setSelectedYear(year);
                }}
                onRefresh={fetchPgData}
                loading={loadingPg}
              />
            </section>

            {/* Grafik Perbandingan PG */}
            <PgComparisonChart
              data={pgChartData}
              indicator={selectedIndicator}
              loading={loadingPg}
            />

            {/* Tabel Summary Bulanan per PG */}
            <PgSummaryTable
              rows={pgSummaryRows}
              total={pgTableTotal}
              selectedPg={selectedTablePg}
              onSelectPg={setSelectedTablePg}
              loading={loadingPg}
            />
          </div>
        )}

        {/* ========================================================= */}
        {/* VIEW 2: Evaluasi Sulam Antar Wilayah (PG1 AW01--AW07) */}
        {/* ========================================================= */}
        {activeTab === "antar-wilayah" && (
          <div className="space-y-4">
            {/* ── STICKY / FREEZE MAIN FILTER SECTION (BULAN & TAHUN, DI BAWAH PILL BAR) ── */}
            <section className="sticky top-[110px] sm:top-[126px] z-20 bg-[#F7F9F7] py-1" suppressHydrationWarning>
              <WilayahMainFilters
                selectedMonth={selectedMonth}
                onMonthChange={(m) => {
                  manualMonthSelectedRef.current = true;
                  setSelectedMonth(m);
                  setCurrentPage(1);
                }}
                monthsWithData={monthsWithData}
                selectedYear={selectedYear}
                availableYears={availableYears}
                onYearChange={(year) => {
                  manualMonthSelectedRef.current = false;
                  setSelectedYear(year);
                  setCurrentPage(1);
                }}
                onRefresh={fetchWilayahData}
                loading={loadingWilayah}
              />
            </section>

            {/* 1. Perbandingan Bulanan (Selalu 12 Bulan) */}
            <MonthlyMatrixSection
              tkChartData={wilayahData.bagian1?.tkChartData || []}
              tkMatrixRows={wilayahData.bagian1?.tkMatrixRows || []}
              batangTkChartData={wilayahData.bagian1?.batangTkChartData || []}
              batangTkMatrixRows={wilayahData.bagian1?.batangTkMatrixRows || []}
              regions={wilayahData.bagian1?.regions || []}
              loading={loadingWilayah}
            />

            {/* 2. Analisis per Wilayah (4 Grafik) */}
            <MonthlyAnalysisSection
              selectedMonth={selectedMonth}
              chartsData={wilayahData.bagian2?.charts || []}
              loading={loadingWilayah}
            />

            {/* 3. Tabel Detail Seluruh Lokasi (Scrollable + Filter Wilayah) */}
            {(() => {
              const selectedLocationKey = selectedLocation
                ? `${selectedLocation.wilayah}__${selectedLocation.lokasi}`
                : null;
              const locationMonthlyMetricData =
                selectedLocationKey && wilayahData.bagian4?.locationMonthlyMap?.[selectedLocationKey]
                  ? wilayahData.bagian4.locationMonthlyMap[selectedLocationKey]
                  : [];

              // Ambil data mandor khusus lokasi jika dipilih; jika tidak dipilih maka kosong
              const locationMandorData =
                selectedLocationKey && wilayahData.bagian5?.locationMandorMap?.[selectedLocationKey]
                  ? wilayahData.bagian5.locationMandorMap[selectedLocationKey]
                  : null;

              const activeRekapMandor = locationMandorData ? locationMandorData.rekapMandor : [];
              const activeHistoriMandor = locationMandorData ? locationMandorData.historiMandor : [];

              return (
                <>
                  <LocationDetailTable
                    locations={wilayahData.bagian3?.locations || []}
                    totalCount={wilayahData.bagian3?.totalCount || 0}
                    locationTotal={wilayahData.bagian3?.locationTotal}
                    monthName={wilayahData.monthName || "Januari"}
                    loading={loadingWilayah}
                    selectedLocationKey={selectedLocationKey}
                    onSelectLocation={(loc) => {
                      setSelectedLocation(loc);
                      if (loc) {
                        if (!loadingWilayah) {
                          setTimeout(() => scrollToElement(locationChartRef), 80);
                        } else {
                          setPendingScrollTo("chart");
                        }
                      }
                    }}
                  />

                  {/* 4. Grafik Analisa Bulanan per Lokasi (Click Action dari Tabel Lokasi & Klik Bar Bulan) */}
                  <div ref={locationChartRef} id="section-location-monthly-chart" className="scroll-mt-44 sm:scroll-mt-52">
                    <LocationMonthlyChart
                      selectedLocation={selectedLocation}
                      selectedYear={selectedYear}
                      data={locationMonthlyMetricData}
                      selectedMonth={selectedMonth}
                      onSelectMonth={handleSelectMonthFromChart}
                      loading={loadingWilayah}
                    />
                  </div>

                  {/* 5. Analisa Mandor (Rekap Bulanan di Kiri & Histori Harian di Kanan) */}
                  <div ref={mandorSectionRef} id="section-mandor-analysis" className="scroll-mt-44 sm:scroll-mt-52">
                    <MandorAnalysisSection
                      selectedLocation={selectedLocation}
                      onResetLocation={() => setSelectedLocation(null)}
                      selectedYear={selectedYear}
                      selectedMonth={selectedMonth}
                      monthName={wilayahData.monthName || "Januari"}
                      rekapData={activeRekapMandor}
                      historiData={activeHistoriMandor}
                      loading={loadingWilayah}
                    />
                  </div>
                </>
              );
            })()}
          </div>
        )}
      </main>
    </div>
  );
}
