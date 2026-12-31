import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

function toIsoDate(val: Date | null): string | null {
  return val ? val.toISOString().split("T")[0] : null;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const scope = (searchParams.get("scope") || "wip").toLowerCase().trim();
    const table = (searchParams.get("table") || "mastersheet").toLowerCase().trim();
    const search = searchParams.get("search")?.trim() || "";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.max(1, parseInt(searchParams.get("limit") || "50", 10));

    const wilayah = searchParams.get("wilayah")?.trim();
    const status = searchParams.get("status")?.trim();
    const periode = searchParams.get("periode")?.trim();
    const tahun = searchParams.get("tahun")?.trim();

    const skip = (page - 1) * limit;
    let data: unknown[] = [];
    let total = 0;
    let filterOptions: Record<string, unknown> = {};

    if (scope === "hpp") {
      if (table === "mastersheet") {
        const andConditions: Record<string, unknown>[] = [];
        if (search) {
          andConditions.push({
            OR: [
              { idMaster: { contains: search, mode: "insensitive" as const } },
              { lokasi: { contains: search, mode: "insensitive" as const } },
              { wilayah: { contains: search, mode: "insensitive" as const } },
              { jenisBibit: { contains: search, mode: "insensitive" as const } },
              { kelasBibit: { contains: search, mode: "insensitive" as const } },
              { status: { contains: search, mode: "insensitive" as const } },
            ],
          });
        }
        if (wilayah && wilayah !== "all") {
          andConditions.push({ wilayah: { equals: wilayah, mode: "insensitive" as const } });
        }
        if (status && status !== "all") {
          andConditions.push({ status: { equals: status, mode: "insensitive" as const } });
        }
        const where = andConditions.length > 0 ? { AND: andConditions } : {};

        const [rawList, rawCount, distinctWilayah, distinctStatus] = await Promise.all([
          prisma.hppMasterSheet.findMany({
            where,
            skip,
            take: limit,
            orderBy: [{ wilayah: "asc" }, { lokasi: "asc" }, { idMaster: "asc" }],
          }),
          prisma.hppMasterSheet.count({ where }),
          prisma.hppMasterSheet.findMany({ select: { wilayah: true }, distinct: ["wilayah"], orderBy: { wilayah: "asc" } }),
          prisma.hppMasterSheet.findMany({ select: { status: true }, distinct: ["status"], orderBy: { status: "asc" } }),
        ]);

        data = rawList.map((item) => ({
          ...item,
          tanggalRawat: toIsoDate(item.tanggalRawat),
          tanggalTanam: toIsoDate(item.tanggalTanam),
          tanggalForcingStandard: toIsoDate(item.tanggalForcingStandard),
          tanggalRenForcing: toIsoDate(item.tanggalRenForcing),
          tanggalRealForcing: toIsoDate(item.tanggalRealForcing),
          tanggalSelesaiPanen: toIsoDate(item.tanggalSelesaiPanen),
        }));
        total = rawCount;
        filterOptions = {
          wilayahList: distinctWilayah.map((x) => x.wilayah).filter(Boolean),
          statusList: distinctStatus.map((x) => x.status).filter(Boolean),
        };
      } else if (table === "budget") {
        const andConditions: Record<string, unknown>[] = [];
        if (search) {
          andConditions.push({
            OR: [
              { idBudget: { contains: search, mode: "insensitive" as const } },
              { group: { contains: search, mode: "insensitive" as const } },
              { status: { contains: search, mode: "insensitive" as const } },
            ],
          });
        }
        if (status && status !== "all") {
          andConditions.push({ status: { equals: status, mode: "insensitive" as const } });
        }
        if (periode && periode !== "all") {
          const pNum = parseInt(periode, 10);
          if (!Number.isNaN(pNum)) andConditions.push({ periode: pNum });
        }
        const where = andConditions.length > 0 ? { AND: andConditions } : {};

        const [rawList, rawCount, distinctStatus, distinctPeriode] = await Promise.all([
          prisma.hppBudget.findMany({
            where,
            skip,
            take: limit,
            orderBy: [{ periode: "asc" }, { group: "asc" }, { idBudget: "asc" }],
          }),
          prisma.hppBudget.count({ where }),
          prisma.hppBudget.findMany({ select: { status: true }, distinct: ["status"], orderBy: { status: "asc" } }),
          prisma.hppBudget.findMany({ select: { periode: true }, distinct: ["periode"], orderBy: { periode: "asc" } }),
        ]);

        data = rawList.map((item) => ({ ...item, budget: Number(item.budget) }));
        total = rawCount;
        filterOptions = {
          statusList: distinctStatus.map((x) => x.status).filter(Boolean),
          periodeList: distinctPeriode.map((x) => x.periode),
        };
      } else if (table === "lokasi") {
        const andConditions: Record<string, unknown>[] = [];
        if (search) {
          andConditions.push({
            OR: [
              { idLokasiHpp: { contains: search, mode: "insensitive" as const } },
              { idMaster: { contains: search, mode: "insensitive" as const } },
              { lokasi: { contains: search, mode: "insensitive" as const } },
              { wilayah: { contains: search, mode: "insensitive" as const } },
              { idBudget: { contains: search, mode: "insensitive" as const } },
              { status: { contains: search, mode: "insensitive" as const } },
              { group: { contains: search, mode: "insensitive" as const } },
              { descGroup: { contains: search, mode: "insensitive" as const } },
              { jenisBiaya: { contains: search, mode: "insensitive" as const } },
            ],
          });
        }
        if (periode && periode !== "all") {
          const pNum = parseInt(periode, 10);
          if (!Number.isNaN(pNum)) andConditions.push({ periode: pNum });
        }
        if (tahun && tahun !== "all") {
          const tNum = parseInt(tahun, 10);
          if (!Number.isNaN(tNum)) andConditions.push({ tahun: tNum });
        }
        const where = andConditions.length > 0 ? { AND: andConditions } : {};

        const [rawList, rawCount, distinctPeriode, distinctTahun] = await Promise.all([
          prisma.hppLokasi.findMany({
            where,
            skip,
            take: limit,
            orderBy: [{ periode: "asc" }, { lokasi: "asc" }, { idLokasiHpp: "asc" }],
          }),
          prisma.hppLokasi.count({ where }),
          prisma.hppLokasi.findMany({ select: { periode: true }, distinct: ["periode"], orderBy: { periode: "asc" } }),
          prisma.hppLokasi.findMany({
            select: { tahun: true },
            distinct: ["tahun"],
            where: { tahun: { not: null } },
            orderBy: { tahun: "asc" },
          }),
        ]);

        data = rawList.map((item) => ({
          ...item,
          tanggalRawat: toIsoDate(item.tanggalRawat),
          qtyPanen: Number(item.qtyPanen),
          luasPanen: Number(item.luasPanen),
          luasAktif: Number(item.luasAktif),
          biaya: Number(item.biaya),
        }));
        total = rawCount;
        filterOptions = {
          periodeList: distinctPeriode.map((x) => x.periode),
          tahunList: distinctTahun.map((x) => x.tahun).filter((t): t is number => t !== null),
        };
      } else if (table === "aktivitas") {
        const where = search
          ? {
              OR: [
                { idAktivitas: { contains: search, mode: "insensitive" as const } },
                { idMaster: { contains: search, mode: "insensitive" as const } },
                { lokasi: { contains: search, mode: "insensitive" as const } },
                { aktivitas: { contains: search, mode: "insensitive" as const } },
                { group: { contains: search, mode: "insensitive" as const } },
                { uom: { contains: search, mode: "insensitive" as const } },
              ],
            }
          : {};

        const [rawList, rawCount] = await Promise.all([
          prisma.hppAktivitas.findMany({
            where,
            skip,
            take: limit,
            orderBy: [{ lokasi: "asc" }, { idAktivitas: "asc" }],
          }),
          prisma.hppAktivitas.count({ where }),
        ]);

        data = rawList.map((item) => ({
          ...item,
          tanggalMulaiRawat: toIsoDate(item.tanggalMulaiRawat),
          tanggalMulaiTanam: toIsoDate(item.tanggalMulaiTanam),
          tanggalForcingStandard: toIsoDate(item.tanggalForcingStandard),
          rencanaForcing: toIsoDate(item.rencanaForcing),
          realForcing: toIsoDate(item.realForcing),
          rencanaPanen: toIsoDate(item.rencanaPanen),
          biaya: Number(item.biaya),
          hasil: Number(item.hasil),
        }));
        total = rawCount;
      }
    } else {
      if (table === "mastersheet") {
        const where = search
          ? {
              OR: [
                { lokasi: { contains: search, mode: "insensitive" as const } },
                { wilayah: { contains: search, mode: "insensitive" as const } },
                { kodeBibit: { contains: search, mode: "insensitive" as const } },
                { jenisBibit: { contains: search, mode: "insensitive" as const } },
                { kelasBibit: { contains: search, mode: "insensitive" as const } },
              ],
            }
          : {};
        [data, total] = await Promise.all([
          prisma.wipMasterSheet.findMany({ where, skip, take: limit, orderBy: { lokasi: "asc" } }),
          prisma.wipMasterSheet.count({ where }),
        ]);
      } else if (table === "lokasi") {
        const where = search
          ? {
              OR: [
                { lokasi: { contains: search, mode: "insensitive" as const } },
                { status: { contains: search, mode: "insensitive" as const } },
                { kodeSbt: { contains: search, mode: "insensitive" as const } },
                { groupCost: { contains: search, mode: "insensitive" as const } },
                { keteranganGroupCost: { contains: search, mode: "insensitive" as const } },
                { pupuk: { contains: search, mode: "insensitive" as const } },
              ],
            }
          : {};
        const [rawList, rawCount] = await Promise.all([
          prisma.wipLokasi.findMany({
            where,
            include: { masterSheet: true },
            skip,
            take: limit,
            orderBy: { idLokasi: "asc" },
          }),
          prisma.wipLokasi.count({ where }),
        ]);
        data = rawList.map((item) => ({
          idLokasi: item.idLokasi,
          lokasi: item.lokasi,
          status: item.status,
          kodeSbt: item.kodeSbt,
          umur: item.umur,
          groupCost: item.groupCost,
          keteranganGroupCost: item.keteranganGroupCost || "",
          cost: item.cost,
          luas: item.masterSheet?.luas || 0,
          costHa: item.masterSheet?.luas ? Math.round(item.cost / item.masterSheet.luas) : 0,
          pupuk: item.pupuk || "",
          wilayah: item.masterSheet?.wilayah || "",
          jenisBibit: item.masterSheet?.jenisBibit || "",
          kelasBibit: item.masterSheet?.kelasBibit || "",
        }));
        total = rawCount;
      } else if (table === "sbt") {
        const where = search
          ? {
              OR: [
                { kodeSbt: { contains: search, mode: "insensitive" as const } },
                { status: { contains: search, mode: "insensitive" as const } },
                { pupuk: { contains: search, mode: "insensitive" as const } },
                { jenis: { contains: search, mode: "insensitive" as const } },
                { kelas: { contains: search, mode: "insensitive" as const } },
                { groupCost: { contains: search, mode: "insensitive" as const } },
              ],
            }
          : {};
        [data, total] = await Promise.all([
          prisma.wipSbt.findMany({ where, skip, take: limit, orderBy: { kodeSbt: "asc" } }),
          prisma.wipSbt.count({ where }),
        ]);
      } else if (table === "aktivitas") {
        const where = search
          ? {
              OR: [
                { lokasi: { contains: search, mode: "insensitive" as const } },
                { kode: { contains: search, mode: "insensitive" as const } },
                { aktivitas: { contains: search, mode: "insensitive" as const } },
                { groupCost: { contains: search, mode: "insensitive" as const } },
                { keteranganGroupCost: { contains: search, mode: "insensitive" as const } },
              ],
            }
          : {};
        const [rawList, rawCount] = await Promise.all([
          prisma.wipAktivitas.findMany({
            where,
            include: { masterSheet: true },
            skip,
            take: limit,
            orderBy: { idAktivitas: "asc" },
          }),
          prisma.wipAktivitas.count({ where }),
        ]);
        data = rawList.map((item) => ({
          idAktivitas: item.idAktivitas,
          lokasi: item.lokasi,
          kode: item.kode || "",
          aktivitas: item.aktivitas,
          groupCost: item.groupCost,
          keteranganGroupCost: item.keteranganGroupCost || "",
          biaya: item.biaya,
          luas: item.masterSheet?.luas || 0,
          costHa: item.masterSheet?.luas ? Math.round(item.biaya / item.masterSheet.luas) : 0,
          wilayah: item.masterSheet?.wilayah || "",
          kelasBibit: item.masterSheet?.kelasBibit || "",
        }));
        total = rawCount;
      } else if (table === "history_aktivitas" || table === "historyaktivitas") {
        const where = search
          ? {
              OR: [
                { rowLabels: { contains: search, mode: "insensitive" as const } },
                { lokasi: { contains: search, mode: "insensitive" as const } },
                { kodeAktifitas: { contains: search, mode: "insensitive" as const } },
                { deskripsi: { contains: search, mode: "insensitive" as const } },
                { actCostGroup: { contains: search, mode: "insensitive" as const } },
              ],
            }
          : {};
        [data, total] = await Promise.all([
          prisma.wipHistoryAktivitas.findMany({ where, skip, take: limit, orderBy: { rowLabels: "asc" } }),
          prisma.wipHistoryAktivitas.count({ where }),
        ]);
      } else if (table === "kelengkapan") {
        const where = search
          ? {
              OR: [
                { rowLabels: { contains: search, mode: "insensitive" as const } },
                { kodeBahan: { contains: search, mode: "insensitive" as const } },
                { deskripsiBahan: { contains: search, mode: "insensitive" as const } },
                { group: { contains: search, mode: "insensitive" as const } },
              ],
            }
          : {};
        [data, total] = await Promise.all([
          prisma.wipKelengkapan.findMany({ where, skip, take: limit, orderBy: { id: "asc" } }),
          prisma.wipKelengkapan.count({ where }),
        ]);
      } else if (table === "akum_bahan" || table === "akumbahan") {
        const where = search
          ? {
              OR: [
                { lokasi: { contains: search, mode: "insensitive" as const } },
                { kodeMaterial: { contains: search, mode: "insensitive" as const } },
                { deskripsiMaterial: { contains: search, mode: "insensitive" as const } },
              ],
            }
          : {};
        [data, total] = await Promise.all([
          prisma.wipAkumBahan.findMany({ where, skip, take: limit, orderBy: { id: "asc" } }),
          prisma.wipAkumBahan.count({ where }),
        ]);
      }
    }

    const totalPages = Math.ceil(total / limit) || 1;
    return NextResponse.json({ success: true, data, total, page, limit, totalPages, filterOptions });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    console.error("Error in Nursery preview API:", errMsg);
    const isAuthOrDbMissing =
      errMsg.includes("Authentication failed") || errMsg.includes("does not exist");
    return NextResponse.json(
      {
        success: false,
        message: isAuthOrDbMissing
          ? "Koneksi database Storing gagal. Periksa DATABASE_URL di .env dan pastikan database costcontrol_nursery sudah dibuat serta di-push (db:push)."
          : "Gagal memuat data preview.",
      },
      { status: 500 }
    );
  }
}
