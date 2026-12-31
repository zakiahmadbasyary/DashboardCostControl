"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import HppMainFilters, {
  HppFilterState,
  CostGroupOption,
  MONTH_NAMES,
  getCurrentMonthIndex,
} from "@/components/hpp/HppMainFilters";
import HppTrendAndWilayahCharts, {
  TrendPoint,
  WilayahPoint,
} from "@/components/hpp/HppTrendAndWilayahCharts";
import HppLokasiTable, { LokasiHppItem } from "@/components/hpp/HppLokasiTable";
import HppLocationDetailDrilldown, {
  AktivitasHppItem,
  BudgetItem,
} from "@/components/hpp/HppLocationDetailDrilldown";

export default function HppNurseryView() {
  const [filters, setFilters] = useState<HppFilterState>({
    taksasiFilter: "all",
    costGroupFilter: "all",
    statusFilter: "all",
    periodeFilter: getCurrentMonthIndex(),
    tahunFilter: new Date().getFullYear(),
    reportFilter: "rp_kg",
    wilayahFilter: "all",
  });

  const [selectedLokasiCode, setSelectedLokasiCode] = useState<string | null>(null);
  const [rawLokasiList, setRawLokasiList] = useState<LokasiHppItem[]>([]);
  const [rawAktivitasList, setRawAktivitasList] = useState<AktivitasHppItem[]>([]);
  const [rawBudgetList, setRawBudgetList] = useState<BudgetItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);

    try {
      const [lokasiRes, summaryRes] = await Promise.all([
        fetch("/api/hpp/lokasi", { cache: "no-store" }),
        fetch("/api/hpp/summary", { cache: "no-store" }),
      ]);

      const lokasiData = await lokasiRes.json();
      const summaryData = await summaryRes.json();

      if (lokasiData.status === "success") {
        setRawLokasiList(lokasiData.data || []);
      }

      if (summaryData.status === "success" && summaryData.budgets) {
        setRawBudgetList(summaryData.budgets);
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal menghubungkan ke database HPP Storing"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleFilterChange = (newFilters: HppFilterState | Partial<HppFilterState>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }));
  };

  const handleSelectLokasi = (code: string) => {
    setSelectedLokasiCode(code);
    setTimeout(() => {
      const el = document.getElementById("detail-drilldown-section");
      if (el) {
        const yOffset = window.innerWidth < 640 ? -114 : -132;
        const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset;
        window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
      }
    }, 120);
  };

  const availableGroupOptions = useMemo<CostGroupOption[]>(() => {
    const groupMap: Record<string, string> = {};
    rawLokasiList.forEach((item) => {
      if (item.group && !groupMap[item.group]) {
        groupMap[item.group] = item.descGroup || item.group;
      }
    });

    return Object.entries(groupMap)
      .map(([group, descGroup]) => ({ group, descGroup }))
      .sort((a, b) => {
        const aIsZw = a.group.toUpperCase().startsWith("ZW");
        const bIsZw = b.group.toUpperCase().startsWith("ZW");
        if (aIsZw !== bIsZw) return aIsZw ? 1 : -1;
        return a.group.localeCompare(b.group);
      });
  }, [rawLokasiList]);

  const availableTahunOptions = useMemo<number[]>(() => {
    const yearsSet = new Set<number>();
    rawLokasiList.forEach((item) => {
      const yr =
        item.tahun || (item.tanggalRawat ? new Date(item.tanggalRawat).getFullYear() : null);
      if (yr) yearsSet.add(yr);
    });
    const list = Array.from(yearsSet).sort((a, b) => b - a);
    return list.length > 0 ? list : [new Date().getFullYear()];
  }, [rawLokasiList]);

  useEffect(() => {
    if (availableTahunOptions.length > 0 && !availableTahunOptions.includes(filters.tahunFilter)) {
      setFilters((prev) => ({ ...prev, tahunFilter: availableTahunOptions[0] }));
    }
  }, [availableTahunOptions, filters.tahunFilter]);

  const filteredLokasiList = useMemo(() => {
    return rawLokasiList.filter((item) => {
      if (filters.taksasiFilter === "100_only") {
        const taksasiVal =
          Number(item.luasAktif) > 0
            ? (Number(item.luasPanen) / Number(item.luasAktif)) * 100
            : 0;
        if (Math.round(taksasiVal) < 100) return false;
      }

      if (filters.costGroupFilter !== "all") {
        if (filters.costGroupFilter === "direct_cost") {
          if (!item.group || !item.group.toUpperCase().startsWith("ZN")) return false;
        } else if (filters.costGroupFilter === "indirect_cost") {
          if (!item.group || !item.group.toUpperCase().startsWith("ZW")) return false;
        } else if (item.group !== filters.costGroupFilter) {
          return false;
        }
      }

      if (filters.statusFilter !== "all") {
        const itemStatus = item.status || item.masterSheet?.status;
        if (filters.statusFilter === "NS") {
          if (itemStatus !== "NSSC" && itemStatus !== "NSFC") return false;
        } else if (itemStatus !== filters.statusFilter) {
          return false;
        }
      }

      if (item.periode !== filters.periodeFilter) return false;

      if (filters.wilayahFilter !== "all") {
        const itemWilayah = item.wilayah || item.masterSheet?.wilayah || "-";
        if (itemWilayah.toUpperCase() !== filters.wilayahFilter.toUpperCase()) return false;
      }

      const itemYear =
        item.tahun || (item.tanggalRawat ? new Date(item.tanggalRawat).getFullYear() : null);
      if (itemYear !== Number(filters.tahunFilter)) return false;

      return true;
    });
  }, [rawLokasiList, filters]);

  const sortedLokasiCodes = useMemo(() => {
    const lokasiMap: Record<
      string,
      { totalBiaya: number; qtyPanen: number; luasPanen: number; luasAktif: number }
    > = {};

    filteredLokasiList.forEach((item) => {
      const code = item.idMaster || item.masterSheet?.idMaster || item.lokasi;
      if (!lokasiMap[code]) {
        lokasiMap[code] = {
          totalBiaya: 0,
          qtyPanen: Number(item.qtyPanen || 0),
          luasPanen: Number(item.luasPanen || 0),
          luasAktif: Number(item.luasAktif || 0),
        };
      } else {
        if (lokasiMap[code].luasPanen === 0 && Number(item.luasPanen || 0) > 0) {
          lokasiMap[code].luasPanen = Number(item.luasPanen);
        }
        if (lokasiMap[code].luasAktif === 0 && Number(item.luasAktif || 0) > 0) {
          lokasiMap[code].luasAktif = Number(item.luasAktif);
        }
      }
      lokasiMap[code].totalBiaya += Number(item.biaya || 0);
    });

    const isRpKg = filters.reportFilter === "rp_kg";
    const aggregated = Object.entries(lokasiMap)
      .map(([code, data]) => {
        const taksasi = data.luasAktif > 0 ? (data.luasPanen / data.luasAktif) * 100 : 0;
        const rpKg = data.qtyPanen > 0 ? data.totalBiaya / data.qtyPanen : 0;
        const rpHa = data.luasPanen > 0 ? data.totalBiaya / data.luasPanen : 0;
        return { code, val: isRpKg ? rpKg : rpHa, totalBiaya: data.totalBiaya, taksasi };
      })
      .filter((item) => item.taksasi > 0);

    aggregated.sort((a, b) => (b.val !== a.val ? b.val - a.val : b.totalBiaya - a.totalBiaya));
    return aggregated.map((item) => item.code);
  }, [filteredLokasiList, filters.reportFilter]);

  useEffect(() => {
    setSelectedLokasiCode(sortedLokasiCodes.length > 0 ? sortedLokasiCodes[0] : null);
  }, [sortedLokasiCodes]);

  useEffect(() => {
    if (!selectedLokasiCode) {
      setRawAktivitasList([]);
      return;
    }
    let isMounted = true;
    fetch(
      `/api/hpp/aktivitas?idMaster=${encodeURIComponent(selectedLokasiCode)}&lokasi=${encodeURIComponent(selectedLokasiCode)}`
    )
      .then((res) => res.json())
      .then((data) => {
        if (isMounted && data.status === "success") {
          setRawAktivitasList(data.data || []);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, [selectedLokasiCode]);

  const { trendData, ytdPoint } = useMemo(() => {
    const monthStats: Record<number, { cost: number; qty: number; luas: number }> = {};
    for (let m = 1; m <= 12; m++) monthStats[m] = { cost: 0, qty: 0, luas: 0 };

    let ytdCost = 0;
    let ytdQty = 0;
    let ytdLuas = 0;
    const locMap: Record<string, { cost: number; qty: number; luas: number; periode: number }> = {};

    rawLokasiList.forEach((item) => {
      const itemYear =
        item.tahun || (item.tanggalRawat ? new Date(item.tanggalRawat).getFullYear() : null);
      if (itemYear && itemYear !== Number(filters.tahunFilter)) return;
      if (filters.taksasiFilter === "100_only") {
        const taksasiVal =
          Number(item.luasAktif) > 0
            ? (Number(item.luasPanen) / Number(item.luasAktif)) * 100
            : 0;
        if (Math.round(taksasiVal) < 100) return;
      }
      if (filters.costGroupFilter !== "all") {
        if (filters.costGroupFilter === "direct_cost") {
          if (!item.group || !item.group.toUpperCase().startsWith("ZN")) return;
        } else if (filters.costGroupFilter === "indirect_cost") {
          if (!item.group || !item.group.toUpperCase().startsWith("ZW")) return;
        } else if (item.group !== filters.costGroupFilter) return;
      }
      if (filters.statusFilter !== "all") {
        if (filters.statusFilter === "NS") {
          if (item.status !== "NSSC" && item.status !== "NSFC") return;
        } else if (item.status !== filters.statusFilter) return;
      }
      if (filters.wilayahFilter !== "all") {
        const itemWilayah = item.wilayah || item.masterSheet?.wilayah || "-";
        if (itemWilayah.toUpperCase() !== filters.wilayahFilter.toUpperCase()) return;
      }

      const key = `${item.lokasi}_P${item.periode}`;
      if (!locMap[key]) {
        locMap[key] = {
          cost: 0,
          qty: Number(item.qtyPanen || 0),
          luas: Number(item.luasPanen || 0),
          periode: item.periode,
        };
      }
      locMap[key].cost += Number(item.biaya || 0);
    });

    Object.values(locMap).forEach((loc) => {
      if (monthStats[loc.periode]) {
        monthStats[loc.periode].cost += loc.cost;
        monthStats[loc.periode].qty += loc.qty;
        monthStats[loc.periode].luas += loc.luas;
      }
      ytdCost += loc.cost;
      ytdQty += loc.qty;
      ytdLuas += loc.luas;
    });

    const trendPoints: TrendPoint[] = Object.keys(monthStats).map((monthStr) => {
      const m = Number(monthStr);
      const s = monthStats[m];
      return {
        month: m,
        label: MONTH_NAMES[m - 1].substring(0, 3),
        cost: s.cost,
        qty: s.qty,
        luas: s.luas,
        valRpKg: s.qty > 0 ? s.cost / s.qty : 0,
        valRpHa: s.luas > 0 ? s.cost / s.luas : 0,
      };
    });

    const ytd: TrendPoint = {
      month: 13,
      label: "YTD",
      cost: ytdCost,
      qty: ytdQty,
      luas: ytdLuas,
      valRpKg: ytdQty > 0 ? ytdCost / ytdQty : 0,
      valRpHa: ytdLuas > 0 ? ytdCost / ytdLuas : 0,
    };

    return { trendData: trendPoints, ytdPoint: ytd };
  }, [
    rawLokasiList,
    filters.taksasiFilter,
    filters.costGroupFilter,
    filters.statusFilter,
    filters.wilayahFilter,
    filters.tahunFilter,
  ]);

  const wilayahData = useMemo(() => {
    const regions = ["W01", "W02", "W03", "W04", "W05", "W06", "W07"];
    const regionStats: Record<string, { cost: number; qty: number; luas: number }> = {};
    regions.forEach((r) => {
      regionStats[r] = { cost: 0, qty: 0, luas: 0 };
    });

    const locMap: Record<string, { cost: number; qty: number; luas: number; wilayah: string }> = {};

    rawLokasiList.forEach((item) => {
      if (item.periode !== filters.periodeFilter) return;
      const itemYear =
        item.tahun || (item.tanggalRawat ? new Date(item.tanggalRawat).getFullYear() : null);
      if (itemYear && itemYear !== Number(filters.tahunFilter)) return;
      if (filters.taksasiFilter === "100_only") {
        const taksasiVal =
          Number(item.luasAktif) > 0
            ? (Number(item.luasPanen) / Number(item.luasAktif)) * 100
            : 0;
        if (Math.round(taksasiVal) < 100) return;
      }
      if (filters.costGroupFilter !== "all") {
        if (filters.costGroupFilter === "direct_cost") {
          if (!item.group || !item.group.toUpperCase().startsWith("ZN")) return;
        } else if (filters.costGroupFilter === "indirect_cost") {
          if (!item.group || !item.group.toUpperCase().startsWith("ZW")) return;
        } else if (item.group !== filters.costGroupFilter) return;
      }
      if (filters.statusFilter !== "all") {
        if (filters.statusFilter === "NS") {
          if (item.status !== "NSSC" && item.status !== "NSFC") return;
        } else if (item.status !== filters.statusFilter) return;
      }

      const itemWilayah = item.wilayah || item.masterSheet?.wilayah || "-";
      const key = `${item.lokasi}_P${item.periode}`;
      if (!locMap[key]) {
        locMap[key] = {
          cost: 0,
          qty: Number(item.qtyPanen || 0),
          luas: Number(item.luasPanen || 0),
          wilayah: itemWilayah.toUpperCase(),
        };
      }
      locMap[key].cost += Number(item.biaya || 0);
    });

    Object.values(locMap).forEach((loc) => {
      if (!regionStats[loc.wilayah]) {
        regionStats[loc.wilayah] = { cost: 0, qty: 0, luas: 0 };
      }
      regionStats[loc.wilayah].cost += loc.cost;
      regionStats[loc.wilayah].qty += loc.qty;
      regionStats[loc.wilayah].luas += loc.luas;
    });

    const allRegions = Array.from(new Set([...regions, ...Object.keys(regionStats)]));
    return allRegions.map<WilayahPoint>((reg) => {
      const s = regionStats[reg] || { cost: 0, qty: 0, luas: 0 };
      return {
        wilayah: reg,
        cost: s.cost,
        qty: s.qty,
        luas: s.luas,
        valRpKg: s.qty > 0 ? s.cost / s.qty : 0,
        valRpHa: s.luas > 0 ? s.cost / s.luas : 0,
      };
    });
  }, [
    rawLokasiList,
    filters.taksasiFilter,
    filters.costGroupFilter,
    filters.statusFilter,
    filters.periodeFilter,
    filters.tahunFilter,
  ]);

  const selectedLokasiItems = useMemo(() => {
    if (!selectedLokasiCode) return [];
    return rawLokasiList.filter((item) => {
      const itemKey = item.idMaster || item.masterSheet?.idMaster || item.lokasi;
      if (itemKey !== selectedLokasiCode && item.lokasi !== selectedLokasiCode) return false;
      if (item.periode !== filters.periodeFilter) return false;
      const itemYear =
        item.tahun || (item.tanggalRawat ? new Date(item.tanggalRawat).getFullYear() : null);
      if (itemYear && itemYear !== Number(filters.tahunFilter)) return false;
      if (filters.statusFilter !== "all") {
        const itemStatus = item.status || item.masterSheet?.status;
        if (filters.statusFilter === "NS") {
          if (itemStatus !== "NSSC" && itemStatus !== "NSFC") return false;
        } else if (itemStatus !== filters.statusFilter) return false;
      }
      if (filters.wilayahFilter !== "all") {
        const itemWilayah = item.masterSheet?.wilayah || "";
        if (itemWilayah.toUpperCase() !== filters.wilayahFilter.toUpperCase()) return false;
      }
      return true;
    });
  }, [
    rawLokasiList,
    selectedLokasiCode,
    filters.periodeFilter,
    filters.statusFilter,
    filters.wilayahFilter,
    filters.tahunFilter,
  ]);

  return (
    <div className="flex flex-col gap-6">
      {errorMsg && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold flex items-center justify-between">
          <span>⚠️ {errorMsg}</span>
        </div>
      )}

      {/* Sticky Filter Toolbar di bawah PublicNavTabs */}
      <section className="sticky top-[110px] sm:top-[126px] z-20 font-sans">
        <HppMainFilters
          filters={filters}
          onChangeFilter={handleFilterChange}
          availableGroupOptions={availableGroupOptions}
          availableTahunOptions={availableTahunOptions}
        />
      </section>

      {/* Trend & Per Wilayah Charts */}
      <section className="relative z-0 isolate">
        <HppTrendAndWilayahCharts
          trendData={trendData}
          ytdPoint={ytdPoint}
          wilayahData={wilayahData}
          filters={filters}
          onSelectMonth={(m) => handleFilterChange({ periodeFilter: m })}
          onSelectWilayah={(w) => handleFilterChange({ wilayahFilter: w })}
          loading={loading}
        />
      </section>

      {/* Daftar Lokasi Table */}
      <section id="daftar-lokasi-section" className="relative z-0 isolate scroll-mt-48 sm:scroll-mt-52">
        <HppLokasiTable
          data={filteredLokasiList}
          loading={loading}
          selectedWilayahFilter={filters.wilayahFilter}
          onWilayahFilterChange={(w) => handleFilterChange({ wilayahFilter: w })}
          reportFilter={filters.reportFilter}
          selectedLokasiCode={selectedLokasiCode}
          onSelectLokasi={handleSelectLokasi}
        />
      </section>

      {/* Detail Lokasi Drilldown */}
      {selectedLokasiCode && (
        <section id="detail-drilldown-section" className="pt-2 scroll-mt-28 sm:scroll-mt-[132px]">
          <HppLocationDetailDrilldown
            lokasiCode={selectedLokasiCode}
            lokasiItems={selectedLokasiItems}
            aktivitasItems={rawAktivitasList}
            budgetItems={rawBudgetList}
            reportFilter={filters.reportFilter}
            onClose={() => setSelectedLokasiCode(null)}
          />
        </section>
      )}
    </div>
  );
}
