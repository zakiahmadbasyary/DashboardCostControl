"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { LocationTrendPoint } from "@/types/dashboard";
import { BarChart3 } from "lucide-react";

interface LocationCostTrendChartProps {
  data: LocationTrendPoint[];
  selectedLokasi?: string | null;
  onSelectLokasi?: (item: LocationTrendPoint) => void;
  loading?: boolean;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: LocationTrendPoint }>;
}

const CustomTooltip = ({ active, payload }: CustomTooltipProps) => {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="bg-white border border-[#DDE5DF] rounded-xl p-3.5 shadow-xl text-xs min-w-[220px]">
      <div className="font-bold text-[#17231B] pb-2 mb-2 border-b border-[#DDE5DF] flex items-center justify-between gap-2">
        <span>
          Lokasi: <strong className="text-[#16823B] font-extrabold">{item.lokasi}</strong>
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
        Klik bar untuk lihat kenaikan bulanan &amp; detail
      </div>
    </div>
  );
};

export default function LocationCostTrendChart({
  data,
  selectedLokasi,
  onSelectLokasi,
  loading,
}: LocationCostTrendChartProps) {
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

  return (
    <div className="bg-white border border-[#DDE5DF] rounded-2xl p-5 shadow-xs flex flex-col justify-between">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-[#16823B]/10 text-[#16823B]">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm sm:text-base text-[#17231B]">
              Trend Cost per Lokasi (Umur Saat Ini)
            </h3>
            <p className="text-xs text-[#5F6B63]">
              Cost per Ha (Juta Rp) setiap lokasi pada umur berjalannya. Klik bar untuk pilih lokasi.
            </p>
          </div>
        </div>

        <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#F8FAF9] border border-[#DDE5DF] text-[#5F6B63]">
          {data.length} Lokasi
        </span>
      </div>

      {data.length === 0 ? (
        <div className="h-80 w-full flex flex-col items-center justify-center rounded-xl border border-dashed border-[#DDE5DF] bg-[#F8FAF9] text-center px-4">
          <BarChart3 className="w-8 h-8 text-[#89938D] mb-2" />
          <p className="text-xs font-bold text-[#17231B]">Belum ada data cost per lokasi</p>
          <p className="text-[11px] text-[#5F6B63] mt-1">
            Unggah MasterSheet &amp; Data Lokasi WIP melalui Admin Panel untuk menampilkan grafik.
          </p>
        </div>
      ) : (
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 10, right: 16, left: 4, bottom: 24 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#EAEFEF" vertical={false} />
              <XAxis
                dataKey="lokasi"
                stroke="#5F6B63"
                fontSize={11}
                tickLine={false}
                interval={0}
                angle={data.length > 8 ? -25 : 0}
                textAnchor={data.length > 8 ? "end" : "middle"}
              />
              <YAxis
                stroke="#5F6B63"
                fontSize={11}
                tickLine={false}
                unit="M"
                label={{
                  value: "Cost / Ha (Juta Rp)",
                  angle: -90,
                  position: "insideLeft",
                  offset: 8,
                  fill: "#5F6B63",
                  fontSize: 11,
                }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar
                dataKey="costHaJuta"
                name="Cost / Ha (Juta Rp)"
                radius={[6, 6, 0, 0]}
                maxBarSize={48}
                cursor="pointer"
                onClick={(entry) => {
                  const payload = entry?.payload as LocationTrendPoint | undefined;
                  if (payload && onSelectLokasi) {
                    onSelectLokasi(payload);
                  }
                }}
              >
                {data.map((entry) => {
                  const isSelected =
                    selectedLokasi &&
                    entry.lokasi.toLowerCase() === selectedLokasi.toLowerCase();
                  return (
                    <Cell
                      key={entry.lokasi}
                      fill={isSelected ? "#16823B" : "#8CD16B"}
                      stroke={isSelected ? "#0B6B32" : "none"}
                      strokeWidth={isSelected ? 1.5 : 0}
                    />
                  );
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
