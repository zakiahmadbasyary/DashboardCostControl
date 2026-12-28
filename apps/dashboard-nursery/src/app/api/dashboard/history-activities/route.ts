import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getZnDetail } from "@/lib/filterUtils";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const rawLokasi = searchParams.get("lokasi")?.trim();
    const rawGroupCost = searchParams.get("groupCost")?.trim();

    if (!rawLokasi) {
      return NextResponse.json(
        { success: false, data: [], message: "Parameter 'lokasi' diperlukan." },
        { status: 400 }
      );
    }

    const cleanLokasi = rawLokasi.replace("LOC-", "").trim();
    const where: Record<string, unknown> = {
      lokasi: { equals: cleanLokasi, mode: "insensitive" as const },
    };

    if (rawGroupCost && rawGroupCost !== "all" && rawGroupCost !== "Semua") {
      const znInfo = getZnDetail(rawGroupCost);
      const candidates = new Set<string>([rawGroupCost]);
      if (znInfo?.znCode) candidates.add(znInfo.znCode);
      if (znInfo?.description) candidates.add(znInfo.description);

      where.OR = Array.from(candidates).map((candidate) => ({
        actCostGroup: { equals: candidate, mode: "insensitive" as const },
      }));
    }

    const activeExcludes = await prisma.wipExcludedActivity.findMany({
      where: { isActive: true },
      select: { kodeAktivitas: true },
    });
    const excludedCodes = activeExcludes.map((e) => e.kodeAktivitas);
    if (excludedCodes.length > 0) {
      where.kodeAktifitas = { notIn: excludedCodes };
    }

    const historyItems = await prisma.wipHistoryAktivitas.findMany({
      where,
      orderBy: { tanggalRealisasi: "asc" },
    });

    return NextResponse.json({ success: true, data: historyItems });
  } catch (error: unknown) {
    console.error(
      "Error fetching Nursery history activities:",
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      { success: false, data: [], message: "Gagal memuat data history aktivitas." },
      { status: 500 }
    );
  }
}
