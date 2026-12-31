import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  MonthOption,
  MonthlyCumulativePoint,
  MonthlyLocationTrendResponse,
} from "@/types/dashboard";
import { getZnDetail, matchesGroupCost } from "@/lib/filterUtils";

const MONTH_SHORT_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

function excelSerialToDate(serial: number): Date | null {
  if (!serial || Number.isNaN(serial) || serial <= 0) return null;
  const d = new Date(Math.round((serial - 25569) * 86400 * 1000));
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatMonthLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split("-");
  const mIdx = Math.max(0, Math.min(11, Number(mStr) - 1));
  return `${MONTH_SHORT_ID[mIdx]} ${yStr}`;
}

function matchesHistoryGroupCost(
  actCostGroup: string,
  filterGroupCost: string | undefined
): boolean {
  if (!filterGroupCost || filterGroupCost === "all") return true;
  const group = (actCostGroup || "").trim();
  const upper = group.toUpperCase();

  if (filterGroupCost === "direct" || filterGroupCost === "Direct") {
    return upper.startsWith("ZN") || upper === "DIRECT";
  }
  if (filterGroupCost === "indirect" || filterGroupCost === "Indirect") {
    return upper.startsWith("ZW") || upper === "INDIRECT";
  }
  if (
    filterGroupCost === "exclude_land_rehab" ||
    filterGroupCost === "Exclude Land Rehab"
  ) {
    return upper !== "ZN16" && group.toLowerCase() !== "land rehabilitation";
  }

  const znInfo = getZnDetail(filterGroupCost);
  if (znInfo) {
    return (
      upper === znInfo.znCode.toUpperCase() ||
      group.toLowerCase() === znInfo.description.toLowerCase()
    );
  }
  return group.toLowerCase() === filterGroupCost.toLowerCase();
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status")?.trim();
    const jenisBibit = searchParams.get("jenisBibit")?.trim();
    const kelasBibit = searchParams.get("kelasBibit")?.trim();
    const groupCost = searchParams.get("groupCost")?.trim();
    const requestedMonth = searchParams.get("month")?.trim();

    const lokasiWhere: Record<string, unknown> = {};
    if (status && status !== "all") {
      lokasiWhere.status = status === "NS" ? { in: ["NSSC", "NSFC"] } : status;
    }

    const masterSheetWhere: Record<string, unknown> = {};
    if (jenisBibit && jenisBibit !== "all") masterSheetWhere.jenisBibit = jenisBibit;
    if (kelasBibit && kelasBibit !== "all") masterSheetWhere.kelasBibit = kelasBibit;
    if (Object.keys(masterSheetWhere).length > 0) {
      lokasiWhere.masterSheet = masterSheetWhere;
    }

    const [dbLokasi, activeExcludes] = await Promise.all([
      prisma.wipLokasi.findMany({
        where: lokasiWhere,
        include: { masterSheet: true },
      }),
      prisma.wipExcludedActivity.findMany({
        where: { isActive: true },
        select: { kodeAktivitas: true },
      }),
    ]);

    const locMetaMap = new Map<
      string,
      {
        lokasi: string;
        wilayah: string;
        umur: number;
        luas: number;
        status: string;
        jenisBibit: string;
        kelasBibit: string;
      }
    >();

    for (const item of dbLokasi) {
      if (!item.masterSheet || !matchesGroupCost(item, groupCost)) continue;

      const existing = locMetaMap.get(item.lokasi);
      if (!existing) {
        locMetaMap.set(item.lokasi, {
          lokasi: item.lokasi,
          wilayah: item.masterSheet.wilayah,
          umur: item.umur,
          luas: item.masterSheet.luas > 0 ? item.masterSheet.luas : 1,
          status: item.status,
          jenisBibit: item.masterSheet.jenisBibit,
          kelasBibit: item.masterSheet.kelasBibit,
        });
      } else if (item.umur > existing.umur) {
        existing.umur = item.umur;
      }
    }

    const lokasiNames = Array.from(locMetaMap.keys());
    if (lokasiNames.length === 0) {
      const emptyRes: MonthlyLocationTrendResponse = {
        availableMonths: [],
        selectedMonth: "",
        selectedMonthLabel: "",
        locations: [],
      };
      return NextResponse.json(emptyRes);
    }

    const historyRows = await prisma.wipHistoryAktivitas.findMany({
      where: {
        lokasi: { in: lokasiNames },
      },
      select: {
        lokasi: true,
        tanggalRealisasi: true,
        kodeAktifitas: true,
        actCostGroup: true,
        costTotal: true,
      },
      orderBy: { tanggalRealisasi: "asc" },
    });

    const excludedSet = new Set(activeExcludes.map((e) => e.kodeAktivitas));
    const allMonthKeysSet = new Set<string>();
    const locMonthlyMap = new Map<string, Map<string, number>>();

    for (const loc of lokasiNames) {
      locMonthlyMap.set(loc.toLowerCase(), new Map<string, number>());
    }

    for (const row of historyRows) {
      if (excludedSet.has(row.kodeAktifitas)) continue;
      if (!matchesHistoryGroupCost(row.actCostGroup, groupCost)) continue;

      const d = excelSerialToDate(row.tanggalRealisasi);
      if (!d) continue;

      const year = d.getUTCFullYear();
      const month = d.getUTCMonth() + 1;
      const monthKey = `${year}-${String(month).padStart(2, "0")}`;

      allMonthKeysSet.add(monthKey);

      const locKey = row.lokasi.trim().toLowerCase();
      let monthMap = locMonthlyMap.get(locKey);
      if (!monthMap) {
        monthMap = new Map<string, number>();
        locMonthlyMap.set(locKey, monthMap);
      }
      monthMap.set(monthKey, (monthMap.get(monthKey) || 0) + (row.costTotal || 0));
    }

    const sortedMonthsAsc = Array.from(allMonthKeysSet).sort();
    const availableMonths: MonthOption[] = [...sortedMonthsAsc]
      .reverse()
      .map((monthKey) => ({
        monthKey,
        label: formatMonthLabel(monthKey),
      }));

    if (sortedMonthsAsc.length === 0) {
      const emptyRes: MonthlyLocationTrendResponse = {
        availableMonths: [],
        selectedMonth: "",
        selectedMonthLabel: "",
        locations: [],
      };
      return NextResponse.json(emptyRes);
    }

    const selectedMonth =
      requestedMonth && allMonthKeysSet.has(requestedMonth)
        ? requestedMonth
        : sortedMonthsAsc[sortedMonthsAsc.length - 1];
    const selectedMonthLabel = formatMonthLabel(selectedMonth);

    const locations: MonthlyCumulativePoint[] = Array.from(locMetaMap.values())
      .map((meta) => {
        const monthMap = locMonthlyMap.get(meta.lokasi.toLowerCase());
        let monthlyCost = 0;
        let cumulativeCost = 0;

        if (monthMap) {
          monthlyCost = monthMap.get(selectedMonth) || 0;
          for (const [mKey, costVal] of monthMap.entries()) {
            if (mKey <= selectedMonth) {
              cumulativeCost += costVal;
            }
          }
        }

        const monthlyCostHa = Math.round(monthlyCost / meta.luas);
        const cumulativeCostHa = Math.round(cumulativeCost / meta.luas);

        return {
          ...meta,
          monthKey: selectedMonth,
          label: selectedMonthLabel,
          monthlyCost,
          monthlyCostHa,
          monthlyCostHaJuta: Number((monthlyCostHa / 1_000_000).toFixed(2)),
          cumulativeCost,
          cumulativeCostHa,
          cumulativeCostHaJuta: Number((cumulativeCostHa / 1_000_000).toFixed(2)),
        };
      })
      .sort(
        (a, b) =>
          b.cumulativeCostHa - a.cumulativeCostHa || a.lokasi.localeCompare(b.lokasi)
      );

    const responsePayload: MonthlyLocationTrendResponse = {
      availableMonths,
      selectedMonth,
      selectedMonthLabel,
      locations,
    };

    return NextResponse.json(responsePayload);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Error in Nursery WIP trend-monthly API:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
