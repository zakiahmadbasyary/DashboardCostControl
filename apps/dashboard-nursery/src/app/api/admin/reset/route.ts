import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const scope = String(body.scope || "wip").toLowerCase().trim();
    const category = String(body.category || "").toLowerCase().trim();

    let deletedCount = 0;
    let label = "";

    if (scope === "hpp") {
      if (category === "mastersheet") {
        label = "MasterSheet HPP";
        deletedCount = (await prisma.hppMasterSheet.deleteMany()).count;
      } else if (category === "budget") {
        label = "Data Budget HPP";
        deletedCount = (await prisma.hppBudget.deleteMany()).count;
      } else if (category === "lokasi") {
        label = "Data Lokasi HPP";
        deletedCount = (await prisma.hppLokasi.deleteMany()).count;
      } else if (category === "aktivitas") {
        label = "Data Aktivitas HPP";
        deletedCount = (await prisma.hppAktivitas.deleteMany()).count;
      } else if (category === "all") {
        label = "Seluruh Data HPP Storing";
        const res = await prisma.$transaction([
          prisma.hppAktivitas.deleteMany(),
          prisma.hppLokasi.deleteMany(),
          prisma.hppBudget.deleteMany(),
          prisma.hppMasterSheet.deleteMany(),
        ]);
        deletedCount = res.reduce((acc, r) => acc + r.count, 0);
      } else {
        return NextResponse.json({ success: false, message: `Kategori HPP '${category}' tidak valid.` }, { status: 400 });
      }
    } else {
      if (category === "mastersheet") {
        label = "MasterSheet WIP";
        deletedCount = (await prisma.wipMasterSheet.deleteMany()).count;
      } else if (category === "sbt") {
        label = "Data SBT WIP";
        deletedCount = (await prisma.wipSbt.deleteMany()).count;
      } else if (category === "lokasi") {
        label = "Data Lokasi WIP";
        deletedCount = (await prisma.wipLokasi.deleteMany()).count;
      } else if (category === "aktivitas") {
        label = "Data Aktivitas WIP";
        deletedCount = (await prisma.wipAktivitas.deleteMany()).count;
      } else if (category === "history_aktivitas" || category === "historyaktivitas") {
        label = "History Aktivitas WIP";
        deletedCount = (await prisma.wipHistoryAktivitas.deleteMany()).count;
      } else if (category === "kelengkapan") {
        label = "Kelengkapan WIP";
        deletedCount = (await prisma.wipKelengkapan.deleteMany()).count;
      } else if (category === "akum_bahan" || category === "akumbahan") {
        label = "Akumulasi Bahan WIP";
        deletedCount = (await prisma.wipAkumBahan.deleteMany()).count;
      } else if (category === "all") {
        label = "Seluruh Data WIP Storing";
        const res = await prisma.$transaction([
          prisma.wipAkumBahan.deleteMany(),
          prisma.wipAktivitas.deleteMany(),
          prisma.wipLokasi.deleteMany(),
          prisma.wipHistoryAktivitas.deleteMany(),
          prisma.wipKelengkapan.deleteMany(),
          prisma.wipSbt.deleteMany(),
          prisma.wipMasterSheet.deleteMany(),
        ]);
        deletedCount = res.reduce((acc, r) => acc + r.count, 0);
      } else {
        return NextResponse.json({ success: false, message: `Kategori WIP '${category}' tidak valid.` }, { status: 400 });
      }
    }

    return NextResponse.json({
      success: true,
      count: deletedCount,
      message: `Berhasil mengosongkan ${label}! ${deletedCount.toLocaleString("id-ID")} baris data dihapus.`,
    });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    console.error("Error in Nursery reset API:", errMsg);
    return NextResponse.json(
      { success: false, message: "Gagal mengosongkan data karena kesalahan server internal." },
      { status: 500 }
    );
  }
}
