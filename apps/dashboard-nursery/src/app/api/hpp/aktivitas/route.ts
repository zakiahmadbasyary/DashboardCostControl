import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const lokasi = (searchParams.get("lokasi")?.trim() || "").slice(0, 50);
    const idMaster = (searchParams.get("idMaster")?.trim() || "").slice(0, 100);
    const group = (searchParams.get("group")?.trim() || "").slice(0, 20);

    const where: Record<string, unknown> = {};
    if (idMaster && idMaster !== "all") {
      where.idMaster = idMaster;
    } else if (lokasi && lokasi !== "all") {
      where.lokasi = lokasi;
    }
    if (group && group !== "all") where.group = group;

    const aktivitasList = await prisma.hppAktivitas.findMany({
      where,
      select: {
        idAktivitas: true,
        idMaster: true,
        lokasi: true,
        tanggalMulaiRawat: true,
        tanggalMulaiTanam: true,
        tanggalForcingStandard: true,
        rencanaForcing: true,
        realForcing: true,
        rencanaPanen: true,
        aktivitas: true,
        biaya: true,
        hasil: true,
        uom: true,
        group: true,
      },
      orderBy: { createdAt: "desc" },
      take: (!lokasi && !idMaster) || lokasi === "all" || idMaster === "all" ? 500 : undefined,
    });

    return NextResponse.json({
      status: "success",
      count: aktivitasList.length,
      data: aktivitasList,
    });
  } catch (error: unknown) {
    console.error(
      "Error fetching Nursery HPP aktivitas:",
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      { status: "error", message: "Gagal mengambil data aktivitas HPP" },
      { status: 500 }
    );
  }
}
