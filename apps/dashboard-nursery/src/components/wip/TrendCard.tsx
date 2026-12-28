"use client";

import LocationCostTrendChart from "@/components/wip/LocationCostTrendChart";
import MonthlyCumulativeChart from "@/components/wip/MonthlyCumulativeChart";
import { LocationTrendPoint, MonthlyCumulativePoint } from "@/types/dashboard";

interface TrendCardProps {
  locationTrends: LocationTrendPoint[];
  loadingLocationsTrend?: boolean;
  selectedLokasi?: string | null;
  selectedUmur?: number | null;
  selectedWilayah?: string | null;
  monthlyTrend: MonthlyCumulativePoint[];
  loadingMonthlyTrend?: boolean;
  onSelectLokasi?: (item: LocationTrendPoint) => void;
}

export default function TrendCard({
  locationTrends,
  loadingLocationsTrend,
  selectedLokasi,
  selectedUmur,
  selectedWilayah,
  monthlyTrend,
  loadingMonthlyTrend,
  onSelectLokasi,
}: TrendCardProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
      {/* Grafik 1: Trend Cost per Lokasi (di umurnya saat ini) */}
      <LocationCostTrendChart
        data={locationTrends}
        selectedLokasi={selectedLokasi}
        onSelectLokasi={onSelectLokasi}
        loading={loadingLocationsTrend}
      />

      {/* Grafik 2: Kenaikan Cost Kumulatif per Bulan (1 lokasi terpilih) */}
      <MonthlyCumulativeChart
        lokasi={selectedLokasi}
        umur={selectedUmur}
        wilayah={selectedWilayah}
        data={monthlyTrend}
        loading={loadingMonthlyTrend}
      />
    </div>
  );
}
