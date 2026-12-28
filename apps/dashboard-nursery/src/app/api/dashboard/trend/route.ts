import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { LocationTrendPoint } from "@/types/dashboard";
import { matchesGroupCost } from "@/lib/filterUtils";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status")?.trim();
    const jenisBibit = searchParams.get("jenisBibit")?.trim();
    const kelasBibit = searchParams.get("kelasBibit")?.trim();
    const groupCost = searchParams.get("groupCost")?.trim();

    const where: Record<string, unknown> = {};

    if (status && status !== "all") {
      where.status = status === "NS" ? { in: ["NSSC", "NSFC"] } : status;
    }

    const masterSheetWhere: Record<string, unknown> = {};
    if (jenisBibit && jenisBibit !== "all") masterSheetWhere.jenisBibit = jenisBibit;
    if (kelasBibit && kelasBibit !== "all") masterSheetWhere.kelasBibit = kelasBibit;
    if (Object.keys(masterSheetWhere).length > 0) where.masterSheet = masterSheetWhere;

    const dbLokasi = await prisma.wipLokasi.findMany({
      where,
      include: { masterSheet: true },
    });

    const locMap = new Map<
      string,
      {
        lokasi: string;
        wilayah: string;
        umur: number;
        luas: number;
        status: string;
        jenisBibit: string;
        kelasBibit: string;
        totalCost: number;
      }
    >();

    for (const item of dbLokasi) {
      if (!item.masterSheet || !matchesGroupCost(item, groupCost)) continue;

      const existing = locMap.get(item.lokasi);
      if (!existing) {
        locMap.set(item.lokasi, {
          lokasi: item.lokasi,
          wilayah: item.masterSheet.wilayah,
          umur: item.umur,
          luas: item.masterSheet.luas,
          status: item.status,
          jenisBibit: item.masterSheet.jenisBibit,
          kelasBibit: item.masterSheet.kelasBibit,
          totalCost: item.cost,
        });
      } else {
        existing.totalCost += item.cost;
        if (item.umur > existing.umur) existing.umur = item.umur;
      }
    }

    const result: LocationTrendPoint[] = Array.from(locMap.values())
      .map((entry) => {
        const costHa = entry.luas > 0 ? Math.round(entry.totalCost / entry.luas) : 0;
        const rawJuta = costHa / 1_000_000;
        const costHaJuta = Number(rawJuta.toFixed(2));
        return {
          ...entry,
          costHa,
          costHaJuta,
        };
      })
      .sort((a, b) => b.costHa - a.costHa);

    return NextResponse.json(result);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Error in Nursery WIP trend API:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
