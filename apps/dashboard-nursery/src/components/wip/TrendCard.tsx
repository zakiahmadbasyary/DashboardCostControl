"use client";

import LocationCostTrendChart from "@/components/wip/LocationCostTrendChart";
import MonthlyCumulativeChart from "@/components/wip/MonthlyCumulativeChart";
import {
  LocationTrendPoint,
  MonthOption,
  MonthlyCumulativePoint,
} from "@/types/dashboard";

interface TrendCardProps {
  locationTrends: LocationTrendPoint[];
  loadingLocationsTrend?: boolean;
  selectedLokasi?: string | null;
  availableMonths: MonthOption[];
  selectedMonth: string;
  selectedMonthLabel: string;
  monthlyLocations: MonthlyCumulativePoint[];
  loadingMonthlyTrend?: boolean;
  onSelectMonth?: (monthKey: string) => void;
  onSelectLokasi?: (item: LocationTrendPoint) => void;
  onSelectLokasiFromMonthly?: (item: MonthlyCumulativePoint) => void;
}

export default function TrendCard({
  locationTrends,
  loadingLocationsTrend,
  selectedLokasi,
  availableMonths,
  selectedMonth,
  selectedMonthLabel,
  monthlyLocations,
  loadingMonthlyTrend,
  onSelectMonth,
  onSelectLokasi,
  onSelectLokasiFromMonthly,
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

      {/* Grafik 2: Kenaikan Cost Kumulatif per Bulan (semua lokasi pada bulan terpilih) */}
      <MonthlyCumulativeChart
        data={monthlyLocations}
        availableMonths={availableMonths}
        selectedMonth={selectedMonth}
        selectedMonthLabel={selectedMonthLabel}
        selectedLokasi={selectedLokasi}
        onSelectMonth={onSelectMonth}
        onSelectLokasi={onSelectLokasiFromMonthly}
        loading={loadingMonthlyTrend}
      />
    </div>
  );
}
