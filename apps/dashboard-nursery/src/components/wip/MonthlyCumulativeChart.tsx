"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { MonthlyCumulativePoint } from "@/types/dashboard";
import { TrendingUp } from "lucide-react";

interface MonthlyCumulativeChartProps {
  lokasi?: string | null;
  umur?: number | null;
  wilayah?: string | null;
  data: MonthlyCumulativePoint[];
  loading?: boolean;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: MonthlyCumulativePoint }>;
}

const CustomTooltip = ({ active, payload }: CustomTooltipProps) => {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="bg-white border border-[#DDE5DF] rounded-xl p-3.5 shadow-xl text-xs min-w-[230px]">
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
    </div>
  );
};

export default function MonthlyCumulativeChart({
  lokasi,
  umur,
  wilayah,
  data,
  loading,
}: MonthlyCumulativeChartProps) {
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

  return (
    <div className="bg-white border border-[#DDE5DF] rounded-2xl p-5 shadow-xs flex flex-col justify-between">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-[#16823B]/10 text-[#16823B]">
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

        {lokasi ? (
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#EAF3EC] border border-[#CBE0D1] text-[#16823B] shrink-0">
            {lokasi}
            {wilayah ? ` • ${wilayah}` : ""}
            {umur !== null && umur !== undefined ? ` • Umur ${umur} Bln` : ""}
          </span>
        ) : (
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#F8FAF9] border border-[#DDE5DF] text-[#89938D] shrink-0">
            Belum ada lokasi dipilih
          </span>
        )}
      </div>

      {!lokasi || data.length === 0 ? (
        <div className="h-80 w-full flex flex-col items-center justify-center rounded-xl border border-dashed border-[#DDE5DF] bg-[#F8FAF9] text-center px-4">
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
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{ top: 10, right: 16, left: 4, bottom: 24 }}
            >
              <defs>
                <linearGradient id="nurseryCumulativeFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#16823B" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#16823B" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#EAEFEF" vertical={false} />
              <XAxis dataKey="label" stroke="#5F6B63" fontSize={11} tickLine={false} />
              <YAxis
                stroke="#5F6B63"
                fontSize={11}
                tickLine={false}
                unit="M"
                label={{
                  value: "Kumulatif Cost / Ha (Juta Rp)",
                  angle: -90,
                  position: "insideLeft",
                  offset: 8,
                  fill: "#5F6B63",
                  fontSize: 11,
                }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="cumulativeCostHaJuta"
                name="Kumulatif Cost / Ha (Juta Rp)"
                stroke="#16823B"
                strokeWidth={2.5}
                fill="url(#nurseryCumulativeFill)"
                dot={{ r: 4, fill: "#16823B", stroke: "#ffffff", strokeWidth: 1.5 }}
                activeDot={{ r: 6, fill: "#16823B", stroke: "#ffffff", strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
