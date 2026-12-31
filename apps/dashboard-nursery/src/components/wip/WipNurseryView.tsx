"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import GlobalFilters from "@/components/wip/GlobalFilters";
import TrendCard from "@/components/wip/TrendCard";
import LocationAnalysis from "@/components/wip/LocationAnalysis";
import LocationDetailCard from "@/components/wip/LocationDetailCard";
import GroupCostTable from "@/components/wip/GroupCostTable";
import ActivityTable from "@/components/wip/ActivityTable";
import ActivityDetailCard from "@/components/wip/ActivityDetailCard";
import AkumBahanCard from "@/components/wip/AkumBahanCard";
import {
  DashboardFilter,
  LocationFilter,
  LocationTrendPoint,
  MonthOption,
  MonthlyCumulativePoint,
  LocationData,
  GroupCostData,
  ActivityData,
  HistoryActivityData,
  KelengkapanData,
  AkumBahanData,
} from "@/types/dashboard";
import { dashboardService } from "@/services/dashboardService";

export default function WipNurseryView() {
  const [globalFilters, setGlobalFilters] = useState<DashboardFilter>({
    status: "all",
    jenisBibit: "all",
    kelasBibit: "all",
    groupCost: "all",
  });

  // Nursery memiliki sedikit lokasi, tampilkan semua umur & wilayah secara default
  const [locationFilters, setLocationFilters] = useState<LocationFilter>({
    umur: "all",
    wilayah: "all",
  });

  const [trendData, setTrendData] = useState<LocationTrendPoint[]>([]);
  const [availableMonths, setAvailableMonths] = useState<MonthOption[]>([]);
  const [selectedMonth, setSelectedMonth] = useState<string>("");
  const [activeMonth, setActiveMonth] = useState<string>("");
  const [selectedMonthLabel, setSelectedMonthLabel] = useState<string>("");
  const [monthlyTrend, setMonthlyTrend] = useState<MonthlyCumulativePoint[]>([]);
  const [loadingMonthlyTrend, setLoadingMonthlyTrend] = useState<boolean>(false);

  const [locations, setLocations] = useState<LocationData[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<LocationData | null>(null);

  const [groupCosts, setGroupCosts] = useState<GroupCostData[]>([]);
  const [selectedGroupCost, setSelectedGroupCost] = useState<GroupCostData | null>(null);

  const [activities, setActivities] = useState<ActivityData[]>([]);
  const [selectedActivity, setSelectedActivity] = useState<ActivityData | null>(null);

  const [historyActivities, setHistoryActivities] = useState<HistoryActivityData[]>([]);
  const [selectedHistory, setSelectedHistory] = useState<HistoryActivityData | null>(null);
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);

  const [kelengkapan, setKelengkapan] = useState<KelengkapanData[]>([]);
  const [loadingKelengkapan, setLoadingKelengkapan] = useState<boolean>(false);

  const [akumBahan, setAkumBahan] = useState<AkumBahanData[]>([]);
  const [loadingAkumBahan, setLoadingAkumBahan] = useState<boolean>(false);

  const [loadingTrend, setLoadingTrend] = useState<boolean>(true);
  const [loadingLocations, setLoadingLocations] = useState<boolean>(true);
  const [loadingGroupCosts, setLoadingGroupCosts] = useState<boolean>(false);
  const [loadingActivities, setLoadingActivities] = useState<boolean>(false);

  const [pendingScrollTarget, setPendingScrollTarget] = useState<
    "detail" | "activity-detail" | null
  >(null);

  const scrollToElement = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (!el) return;

    const scrollTop = window.scrollY || window.pageYOffset || document.documentElement.scrollTop;
    const elTop = el.getBoundingClientRect().top + scrollTop;
    let offset = typeof window !== "undefined" && window.innerWidth < 640 ? 114 : 132;

    if (id === "activity-detail-section") {
      const stickyLocEl = document.getElementById("location-detail-section");
      const locHeight = stickyLocEl ? stickyLocEl.getBoundingClientRect().height : 70;
      offset += locHeight + 16;
    }

    window.scrollTo({
      top: Math.max(0, elTop - offset),
      behavior: "smooth",
    });
  }, []);

  const selectedLocationRef = useRef<LocationData | null>(selectedLocation);
  useEffect(() => {
    selectedLocationRef.current = selectedLocation;
  }, [selectedLocation]);

  const handleSelectHistory = useCallback(async (item: HistoryActivityData) => {
    setSelectedHistory(item);
    setLoadingKelengkapan(true);
    try {
      const kelRes = await dashboardService.getKelengkapan(item.rowLabels);
      setKelengkapan(kelRes);
    } catch {
      setKelengkapan([]);
    } finally {
      setLoadingKelengkapan(false);
    }
  }, []);

  const handleSelectGroupCost = useCallback(
    async (gc: GroupCostData, overrideLocCode?: string) => {
      setSelectedGroupCost(gc);
      setSelectedActivity(null);
      setLoadingActivities(true);
      setLoadingHistory(true);
      setSelectedHistory(null);
      setKelengkapan([]);

      const locCode =
        overrideLocCode ||
        selectedLocationRef.current?.lokasi ||
        selectedLocationRef.current?.idLokasi ||
        "";

      try {
        const [actRes, histRes] = await Promise.all([
          dashboardService.getActivities(gc.groupCost, locCode),
          dashboardService.getHistoryActivities(locCode, gc.groupCost),
        ]);
        setActivities(actRes);
        setHistoryActivities(histRes);

        if (histRes && histRes.length > 0) {
          handleSelectHistory(histRes[0]);
        }
      } finally {
        setLoadingActivities(false);
        setLoadingHistory(false);
      }
    },
    [handleSelectHistory]
  );

  const handleSelectLocation = useCallback(
    async (loc: LocationData, shouldScroll: boolean = false) => {
      setSelectedLocation(loc);
      selectedLocationRef.current = loc;
      setSelectedGroupCost(null);
      setSelectedActivity(null);
      setActivities([]);
      setHistoryActivities([]);
      setSelectedHistory(null);
      setKelengkapan([]);
      setLoadingGroupCosts(true);
      setLoadingAkumBahan(true);

      if (shouldScroll) {
        setPendingScrollTarget("detail");
      }

      try {
        const [gcRes, akumRes] = await Promise.all([
          dashboardService.getGroupCosts(loc.lokasi),
          dashboardService.getAkumBahan(loc.lokasi),
        ]);
        setGroupCosts(gcRes);
        setAkumBahan(akumRes);

        if (gcRes && gcRes.length > 0) {
          handleSelectGroupCost(gcRes[0], loc.lokasi);
        }
      } finally {
        setLoadingGroupCosts(false);
        setLoadingAkumBahan(false);
      }
    },
    [handleSelectGroupCost]
  );

  // Fetch Grafik 2 (Kenaikan Kumulatif per Lokasi hingga bulan terpilih)
  useEffect(() => {
    let isMounted = true;
    setLoadingMonthlyTrend(true);
    dashboardService
      .getMonthlyCumulativeTrend(globalFilters, selectedMonth || undefined)
      .then((res) => {
        if (!isMounted) return;
        setAvailableMonths(res.availableMonths);
        setActiveMonth(res.selectedMonth);
        setSelectedMonthLabel(res.selectedMonthLabel);
        setMonthlyTrend(res.locations);
      })
      .finally(() => {
        if (isMounted) setLoadingMonthlyTrend(false);
      });

    return () => {
      isMounted = false;
    };
  }, [globalFilters, selectedMonth]);

  // Handler klik bar pada Grafik 1 -> sinkronkan seluruh drill-down lokasi
  const handleSelectLokasiFromTrend = useCallback(
    (point: LocationTrendPoint) => {
      const existing = locations.find(
        (l) => l.lokasi.toLowerCase() === point.lokasi.toLowerCase()
      );
      if (existing) {
        handleSelectLocation(existing, false);
        return;
      }

      const fallbackLoc: LocationData = {
        idLokasi: `LOC-${point.lokasi}`,
        lokasi: point.lokasi,
        wilayah: point.wilayah,
        umur: point.umur,
        kelas: point.kelasBibit,
        jenisBibit: point.jenisBibit,
        groupCost: globalFilters.groupCost,
        cost: point.totalCost,
        costHa: point.costHa,
        luas: point.luas,
        status: point.status,
      };
      handleSelectLocation(fallbackLoc, false);
    },
    [locations, globalFilters.groupCost, handleSelectLocation]
  );

  // Handler klik bar pada Grafik 2 -> sinkronkan juga dengan seluruh drill-down lokasi
  const handleSelectLokasiFromMonthly = useCallback(
    (point: MonthlyCumulativePoint) => {
      const existing = locations.find(
        (l) => l.lokasi.toLowerCase() === point.lokasi.toLowerCase()
      );
      if (existing) {
        handleSelectLocation(existing, false);
        return;
      }

      const fallbackLoc: LocationData = {
        idLokasi: `LOC-${point.lokasi}`,
        lokasi: point.lokasi,
        wilayah: point.wilayah,
        umur: point.umur,
        kelas: point.kelasBibit,
        jenisBibit: point.jenisBibit,
        groupCost: globalFilters.groupCost,
        cost: point.cumulativeCost,
        costHa: point.cumulativeCostHa,
        luas: point.luas,
        status: point.status,
      };
      handleSelectLocation(fallbackLoc, false);
    },
    [locations, globalFilters.groupCost, handleSelectLocation]
  );

  const isActivityMatch = useCallback((act: ActivityData, h: HistoryActivityData) => {
    if (
      act.kode &&
      h.kodeAktifitas &&
      act.kode.trim().toLowerCase() === h.kodeAktifitas.trim().toLowerCase()
    ) {
      return true;
    }
    if (act.aktivitas && h.deskripsi) {
      const a = act.aktivitas.trim().toLowerCase();
      const d = h.deskripsi.trim().toLowerCase();
      return a === d || d.includes(a) || a.includes(d);
    }
    return false;
  }, []);

  const displayedHistoryActivities = useMemo(() => {
    if (!selectedActivity) return historyActivities;
    return historyActivities.filter((h) => isActivityMatch(selectedActivity, h));
  }, [historyActivities, selectedActivity, isActivityMatch]);

  const handleSelectActivity = useCallback(
    (act: ActivityData) => {
      if (selectedActivity?.idAktivitas === act.idAktivitas) {
        setSelectedActivity(null);
        if (historyActivities.length > 0) handleSelectHistory(historyActivities[0]);
        return;
      }

      setSelectedActivity(act);
      setPendingScrollTarget("activity-detail");

      const matches = historyActivities.filter((h) => isActivityMatch(act, h));
      if (matches.length > 0) {
        handleSelectHistory(matches[0]);
      } else {
        setSelectedHistory(null);
        setKelengkapan([]);
      }
    },
    [selectedActivity, historyActivities, isActivityMatch, handleSelectHistory]
  );

  const handleClearActivityFilter = useCallback(() => {
    setSelectedActivity(null);
    if (historyActivities.length > 0) {
      handleSelectHistory(historyActivities[0]);
    }
  }, [historyActivities, handleSelectHistory]);

  const fetchDashboardData = useCallback(async () => {
    setLoadingTrend(true);
    setLoadingLocations(true);

    try {
      const [trendRes, locRes] = await Promise.all([
        dashboardService.getTrendData(globalFilters),
        dashboardService.getLocations(globalFilters, locationFilters),
      ]);

      setTrendData(trendRes);
      setLocations(locRes);

      const currentSelected = selectedLocationRef.current;
      if (currentSelected && !locRes.some((l) => l.lokasi === currentSelected.lokasi)) {
        setSelectedLocation(null);
        setGroupCosts([]);
        setSelectedGroupCost(null);
        setSelectedActivity(null);
        setActivities([]);
        setHistoryActivities([]);
        setSelectedHistory(null);
        setKelengkapan([]);
        setAkumBahan([]);
      } else if (!currentSelected && locRes.length > 0) {
        handleSelectLocation(locRes[0], false);
      }
    } finally {
      setLoadingTrend(false);
      setLoadingLocations(false);
    }
  }, [globalFilters, locationFilters, handleSelectLocation]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  useEffect(() => {
    if (!pendingScrollTarget) return;

    if (pendingScrollTarget === "detail" && !loadingGroupCosts) {
      const timer = setTimeout(() => {
        scrollToElement("location-detail-section");
        setPendingScrollTarget(null);
      }, 80);
      return () => clearTimeout(timer);
    }

    if (pendingScrollTarget === "activity-detail" && !loadingKelengkapan && !loadingHistory) {
      const timer = setTimeout(() => {
        scrollToElement("activity-detail-section");
        setPendingScrollTarget(null);
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [pendingScrollTarget, loadingGroupCosts, loadingKelengkapan, loadingHistory, scrollToElement]);

  return (
    <div className="flex flex-col gap-8">
      {/* Global Filters Section (Sticky di bawah PublicNavTabs) */}
      <section
        id="global-filters-section"
        className="sticky top-[110px] sm:top-[126px] z-20 bg-[#F7F9F7] py-1 -my-1"
      >
        <GlobalFilters initialFilters={globalFilters} onApplyFilters={setGlobalFilters} />
      </section>

      {/* 2 Grafik Berdampingan: Cost per Lokasi (Kiri) + Kenaikan Kumulatif per Bulan semua Lokasi (Kanan) */}
      <section className="relative z-0 isolate">
        <TrendCard
          locationTrends={trendData}
          loadingLocationsTrend={loadingTrend}
          selectedLokasi={selectedLocation?.lokasi}
          availableMonths={availableMonths}
          selectedMonth={activeMonth || selectedMonth}
          selectedMonthLabel={selectedMonthLabel}
          monthlyLocations={monthlyTrend}
          loadingMonthlyTrend={loadingMonthlyTrend}
          onSelectMonth={setSelectedMonth}
          onSelectLokasi={handleSelectLokasiFromTrend}
          onSelectLokasiFromMonthly={handleSelectLokasiFromMonthly}
        />
      </section>

      {/* Location Analysis Section */}
      <section className="relative z-0 isolate">
        <LocationAnalysis
          locations={locations}
          selectedLocation={selectedLocation}
          locationFilters={locationFilters}
          onFilterChange={setLocationFilters}
          onSelectLocation={(loc) => handleSelectLocation(loc, true)}
          loading={loadingLocations}
        />
      </section>

      {/* Location Detail Card Section */}
      <section
        id="location-detail-section"
        className={`scroll-mt-28 sm:scroll-mt-[132px] ${
          selectedLocation
            ? "sm:sticky sm:top-[126px] sm:z-[25] sm:bg-[#F7F9F7] sm:py-1.5 sm:-mb-1.5"
            : ""
        }`}
      >
        <LocationDetailCard selectedLocation={selectedLocation} />
      </section>

      {/* Downstream Cascading Section: Group Cost -> Activity */}
      <section className="relative z-0 isolate grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <GroupCostTable
          selectedLocation={selectedLocation}
          groupCosts={groupCosts}
          selectedGroupCost={selectedGroupCost}
          onSelectGroupCost={handleSelectGroupCost}
          loading={loadingGroupCosts}
        />

        <ActivityTable
          selectedGroupCost={selectedGroupCost}
          selectedLocation={selectedLocation}
          activities={activities}
          loading={loadingActivities}
          selectedActivity={selectedActivity}
          onSelectActivity={handleSelectActivity}
        />
      </section>

      {/* Section Detail Aktivitas */}
      <section id="activity-detail-section" className="relative z-0 isolate scroll-mt-36 sm:scroll-mt-40">
        <ActivityDetailCard
          selectedLocation={selectedLocation}
          selectedGroupCost={selectedGroupCost}
          historyActivities={displayedHistoryActivities}
          loadingHistory={loadingHistory}
          selectedHistory={selectedHistory}
          onSelectHistory={handleSelectHistory}
          kelengkapan={kelengkapan}
          loadingKelengkapan={loadingKelengkapan}
          selectedActivityFilter={selectedActivity}
          onClearActivityFilter={handleClearActivityFilter}
        />
      </section>

      {/* Section Akumulasi Bahan */}
      <section className="relative z-0 isolate">
        <AkumBahanCard
          selectedLocation={selectedLocation}
          data={akumBahan}
          loading={loadingAkumBahan}
        />
      </section>
    </div>
  );
}
