import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { MonthlyCumulativePoint } from "@/types/dashboard";
import { getZnDetail } from "@/lib/filterUtils";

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
    const rawLokasi = searchParams.get("lokasi")?.trim();
    const groupCost = searchParams.get("groupCost")?.trim();

    if (!rawLokasi) {
      return NextResponse.json([]);
    }

    const cleanLokasi = rawLokasi.replace("LOC-", "").slice(0, 50);

    const [masterSheet, activeExcludes, historyRows] = await Promise.all([
      prisma.wipMasterSheet.findUnique({
        where: { lokasi: cleanLokasi },
        select: { luas: true },
      }),
      prisma.wipExcludedActivity.findMany({
        where: { isActive: true },
        select: { kodeAktivitas: true },
      }),
      prisma.wipHistoryAktivitas.findMany({
        where: {
          lokasi: { equals: cleanLokasi, mode: "insensitive" },
        },
        select: {
          tanggalRealisasi: true,
          kodeAktifitas: true,
          actCostGroup: true,
          costTotal: true,
        },
        orderBy: { tanggalRealisasi: "asc" },
      }),
    ]);

    const excludedSet = new Set(activeExcludes.map((e) => e.kodeAktivitas));
    const luas = masterSheet?.luas && masterSheet.luas > 0 ? masterSheet.luas : 1;

    const monthlyMap = new Map<string, number>();

    for (const row of historyRows) {
      if (excludedSet.has(row.kodeAktifitas)) continue;
      if (!matchesHistoryGroupCost(row.actCostGroup, groupCost)) continue;

      const d = excelSerialToDate(row.tanggalRealisasi);
      if (!d) continue;

      const year = d.getUTCFullYear();
      const month = d.getUTCMonth() + 1;
      const monthKey = `${year}-${String(month).padStart(2, "0")}`;
      monthlyMap.set(monthKey, (monthlyMap.get(monthKey) || 0) + (row.costTotal || 0));
    }

    const sortedKeys = Array.from(monthlyMap.keys()).sort();
    let runningCost = 0;

    const result: MonthlyCumulativePoint[] = sortedKeys.map((monthKey) => {
      const [yStr, mStr] = monthKey.split("-");
      const mIdx = Math.max(0, Math.min(11, Number(mStr) - 1));
      const label = `${MONTH_SHORT_ID[mIdx]} ${yStr.slice(-2)}`;

      const monthlyCost = monthlyMap.get(monthKey) || 0;
      runningCost += monthlyCost;

      const monthlyCostHa = Math.round(monthlyCost / luas);
      const cumulativeCostHa = Math.round(runningCost / luas);

      return {
        monthKey,
        label,
        monthlyCost,
        monthlyCostHa,
        monthlyCostHaJuta: Number((monthlyCostHa / 1_000_000).toFixed(2)),
        cumulativeCost: runningCost,
        cumulativeCostHa,
        cumulativeCostHaJuta: Number((cumulativeCostHa / 1_000_000).toFixed(2)),
      };
    });

    return NextResponse.json(result);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Error in Nursery WIP trend-monthly API:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
