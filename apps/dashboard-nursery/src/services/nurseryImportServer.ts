import prisma from "@/lib/prisma";
import {
  getExcelVal,
  insertInChunks,
  limitStr,
  parseExcelDate,
  parseExcelDateSerial,
  parseNum,
} from "@/lib/excelHelpers";

const TRANSACTION_CONFIG = {
  maxWait: 60000,
  timeout: 300000,
};

export interface ImportResult {
  success: boolean;
  message: string;
  count?: number;
  statusCode?: number;
}

function normalizeCategory(raw: string): string {
  return raw.toLowerCase().trim();
}

export async function importWipCategory(
  rawCategory: string,
  rawRows: Record<string, unknown>[]
): Promise<ImportResult> {
  const category = normalizeCategory(rawCategory);

  if (category === "mastersheet") {
    const parsedRows = rawRows
      .map((row) => {
        const lokasi = String(getExcelVal(row, ["lokasi"]) || "").trim();
        if (!lokasi) return null;
        return {
          lokasi,
          wilayah: String(getExcelVal(row, ["wilayah"]) || "").trim(),
          luas: parseNum(getExcelVal(row, ["luas"]), 0),
          kodeBibit: String(
            getExcelVal(row, ["kode_bibit", "kode bibit", "kode bibit lokasi"]) || ""
          ).trim(),
          jenisBibit: String(getExcelVal(row, ["jenis_bibit", "jenis"]) || "").trim(),
          kelasBibit: String(getExcelVal(row, ["kelas_bibit", "kelas"]) || "").trim(),
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    if (parsedRows.length === 0) {
      return {
        success: false,
        statusCode: 400,
        message: "Kolom wajib 'Lokasi' tidak ditemukan atau semua data kosong.",
      };
    }

    const uniqueMasterSheets = Array.from(
      new Map(parsedRows.map((r) => [r.lokasi, r])).values()
    );

    await prisma.$transaction(async (tx) => {
      await tx.wipMasterSheet.deleteMany();
      await insertInChunks(uniqueMasterSheets, 3000, (batch) =>
        tx.wipMasterSheet.createMany({ data: batch })
      );
    }, TRANSACTION_CONFIG);

    return {
      success: true,
      count: uniqueMasterSheets.length,
      message: `Berhasil mengunggah MasterSheet WIP (${uniqueMasterSheets.length.toLocaleString("id-ID")} baris).`,
    };
  }

  if (category === "sbt") {
    const parsedRows = rawRows
      .map((row) => {
        const kodeSbt = String(getExcelVal(row, ["kode_sbt", "kode sbt", "kode", "code_sbt"]) || "").trim();
        if (!kodeSbt) return null;
        const umurRaw = getExcelVal(row, ["umur"]);
        return {
          kodeSbt,
          nilaiSbt: parseNum(getExcelVal(row, ["nilai_sbt", "nilai sbt", "sbt"]), 0),
          status: String(getExcelVal(row, ["status"]) || "").trim() || null,
          pupuk: String(getExcelVal(row, ["pupuk"]) || "").trim() || null,
          jenis: String(getExcelVal(row, ["jenis", "jenis_bibit"]) || "").trim() || null,
          kelas: String(getExcelVal(row, ["kelas", "kelas_bibit"]) || "").trim() || null,
          groupCost: String(getExcelVal(row, ["group_cost", "group cost"]) || "").trim() || null,
          umur: umurRaw !== undefined && umurRaw !== "" ? Math.round(parseNum(umurRaw, 0)) : null,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    if (parsedRows.length === 0) {
      return {
        success: false,
        statusCode: 400,
        message: "Kolom wajib 'Kode' / 'kode_sbt' tidak ditemukan atau semua data kosong.",
      };
    }

    const uniqueSbts = Array.from(new Map(parsedRows.map((r) => [r.kodeSbt, r])).values());

    await prisma.$transaction(async (tx) => {
      await tx.wipSbt.deleteMany();
      await insertInChunks(uniqueSbts, 3000, (batch) =>
        tx.wipSbt.createMany({ data: batch })
      );
    }, TRANSACTION_CONFIG);

    return {
      success: true,
      count: uniqueSbts.length,
      message: `Berhasil mengunggah Data SBT WIP (${uniqueSbts.length.toLocaleString("id-ID")} baris).`,
    };
  }

  if (category === "lokasi") {
    const masterSheets = await prisma.wipMasterSheet.findMany({
      select: { lokasi: true, jenisBibit: true, kelasBibit: true },
    });
    if (masterSheets.length === 0) {
      return {
        success: false,
        statusCode: 400,
        message: "MasterSheet WIP belum tersedia. Unggah MasterSheet terlebih dahulu (Langkah 1).",
      };
    }

    const msMap = new Map(masterSheets.map((m) => [m.lokasi, m]));
    const existingSbts = await prisma.wipSbt.findMany({ select: { kodeSbt: true } });
    const uniqueSbtSet = new Set(existingSbts.map((s) => s.kodeSbt));
    const defaultSbtCode = "DEFAULT_SBT";

    if (!uniqueSbtSet.has(defaultSbtCode)) {
      await prisma.wipSbt.upsert({
        where: { kodeSbt: defaultSbtCode },
        update: {},
        create: { kodeSbt: defaultSbtCode, nilaiSbt: 0, status: "DEFAULT", groupCost: "Semua" },
      });
      uniqueSbtSet.add(defaultSbtCode);
    }

    const missingSbtCodes = new Set<string>();

    const parsedRows = rawRows
      .map((row) => {
        const lokasiCode = String(getExcelVal(row, ["lokasi"]) || "").trim();
        const ms = msMap.get(lokasiCode);
        if (!ms) return null;

        const status = String(getExcelVal(row, ["status"]) || "").trim();
        const pupuk = String(getExcelVal(row, ["pupuk"]) || "").trim();
        const jenisRaw = String(ms.jenisBibit || "").trim();
        const jenisCode = jenisRaw.charAt(0).toUpperCase() || "N";
        const kelasRaw = String(getExcelVal(row, ["kelas_bibit", "kelas"]) || ms.kelasBibit || "").trim();
        const kelasCode = kelasRaw.charAt(0).toUpperCase() || "B";
        const gcCode = String(getExcelVal(row, ["group_cost", "group cost"]) || "").trim();
        const ketGroupCost = String(getExcelVal(row, ["keterangan_group_cost"]) || "").trim();
        const gc = ketGroupCost || gcCode;
        const umur = Math.round(parseNum(getExcelVal(row, ["umur"]), 0));
        const rowKodeSbt = String(getExcelVal(row, ["kode_sbt", "kode sbt"]) || "").trim();

        const specificCode =
          status === "NSSC"
            ? `NSSC${gc}${umur}`
            : `${status}${pupuk}${jenisCode}${kelasCode}${gc}${umur}`;

        let finalKodeSbt = defaultSbtCode;
        if (rowKodeSbt && (uniqueSbtSet.has(rowKodeSbt) || missingSbtCodes.has(rowKodeSbt))) {
          finalKodeSbt = rowKodeSbt;
        } else if (uniqueSbtSet.has(specificCode) || missingSbtCodes.has(specificCode)) {
          finalKodeSbt = specificCode;
        } else if (specificCode) {
          finalKodeSbt = specificCode;
          missingSbtCodes.add(specificCode);
        }

        return {
          lokasi: lokasiCode,
          status,
          kodeSbt: finalKodeSbt,
          umur,
          groupCost: gcCode || ketGroupCost || "General",
          keteranganGroupCost: ketGroupCost || undefined,
          cost: parseNum(getExcelVal(row, ["cost"]), 0),
          pupuk: pupuk || undefined,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    if (parsedRows.length === 0) {
      return {
        success: false,
        statusCode: 400,
        message: "Semua baris Data Lokasi tidak cocok dengan MasterSheet WIP atau data kosong.",
      };
    }

    if (missingSbtCodes.size > 0) {
      await prisma.wipSbt.createMany({
        data: Array.from(missingSbtCodes).map((code) => ({
          kodeSbt: code,
          nilaiSbt: 0,
          status: "AUTO_GENERATED",
        })),
        skipDuplicates: true,
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.wipLokasi.deleteMany();
      await insertInChunks(parsedRows, 3000, (batch) =>
        tx.wipLokasi.createMany({ data: batch })
      );
    }, TRANSACTION_CONFIG);

    return {
      success: true,
      count: parsedRows.length,
      message: `Berhasil mengunggah Data Lokasi WIP (${parsedRows.length.toLocaleString("id-ID")} baris).`,
    };
  }

  if (category === "aktivitas") {
    const masterSheets = await prisma.wipMasterSheet.findMany({ select: { lokasi: true } });
    if (masterSheets.length === 0) {
      return {
        success: false,
        statusCode: 400,
        message: "MasterSheet WIP belum tersedia. Unggah MasterSheet terlebih dahulu (Langkah 1).",
      };
    }

    const msSet = new Set(masterSheets.map((m) => m.lokasi));
    const parsedRows = rawRows
      .map((row) => {
        const lokasiCode = String(getExcelVal(row, ["lokasi"]) || "").trim();
        const aktivitas = String(getExcelVal(row, ["aktivitas"]) || "").trim();
        if (!lokasiCode || !aktivitas || !msSet.has(lokasiCode)) return null;

        const groupCostCode = String(getExcelVal(row, ["group_cost", "group cost", "group"]) || "").trim();
        const ketGroupCost = String(getExcelVal(row, ["keterangan_group_cost"]) || "").trim();
        const kode = String(getExcelVal(row, ["kode", "kode_aktifitas", "kode_aktivitas"]) || "").trim();

        return {
          lokasi: lokasiCode,
          kode: kode || undefined,
          aktivitas,
          groupCost: groupCostCode || ketGroupCost || "General",
          keteranganGroupCost: ketGroupCost || undefined,
          biaya: parseNum(getExcelVal(row, ["biaya"]), 0),
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    if (parsedRows.length === 0) {
      return {
        success: false,
        statusCode: 400,
        message: "Semua baris Data Aktivitas tidak cocok dengan MasterSheet WIP atau kosong.",
      };
    }

    await prisma.$transaction(async (tx) => {
      await tx.wipAktivitas.deleteMany();
      await insertInChunks(parsedRows, 3000, (batch) =>
        tx.wipAktivitas.createMany({ data: batch })
      );
    }, TRANSACTION_CONFIG);

    return {
      success: true,
      count: parsedRows.length,
      message: `Berhasil mengunggah Data Aktivitas WIP (${parsedRows.length.toLocaleString("id-ID")} baris).`,
    };
  }

  if (category === "history_aktivitas" || category === "historyaktivitas") {
    const parsedRows = rawRows
      .map((row) => {
        const rowLabels = String(getExcelVal(row, ["row_labels", "row labels", "row label"]) || "").trim();
        if (!rowLabels) return null;

        return {
          rowLabels,
          tanggalRealisasi: parseExcelDateSerial(getExcelVal(row, ["tanggal_realisasi", "tanggal"])),
          lokasi: String(getExcelVal(row, ["lokasi"]) || "").trim(),
          kodeAktifitas: String(getExcelVal(row, ["kode_aktifitas", "kode_aktivitas", "kode"]) || "").trim(),
          deskripsi: String(getExcelVal(row, ["deskripsi", "aktivitas"]) || "").trim(),
          actCostGroup: String(getExcelVal(row, ["act_cost_group", "group_cost", "group"]) || "").trim(),
          satuanHasil: String(getExcelVal(row, ["satuan_hasil", "uom"]) || "").trim() || null,
          costCharge: parseNum(getExcelVal(row, ["cost_charge"]), 0),
          hasilCharge: parseNum(getExcelVal(row, ["hasil_charge"]), 0),
          costMaterial: parseNum(getExcelVal(row, ["cost_material"]), 0),
          hasilMaterial: parseNum(getExcelVal(row, ["hasil_material"]), 0),
          costUpah: parseNum(getExcelVal(row, ["cost_upah"]), 0),
          hasilUpah: parseNum(getExcelVal(row, ["hasil_upah"]), 0),
          costTotal: parseNum(getExcelVal(row, ["cost_total", "total_cost", "biaya"]), 0),
          hasilTotal: parseNum(getExcelVal(row, ["hasil_total", "total_hasil"]), 0),
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    if (parsedRows.length === 0) {
      return {
        success: false,
        statusCode: 400,
        message: "Kolom wajib 'Row Labels' tidak ditemukan atau semua data kosong.",
      };
    }

    const uniqueHistory = Array.from(
      new Map(parsedRows.map((r) => [r.rowLabels, r])).values()
    );

    await prisma.$transaction(async (tx) => {
      await tx.wipHistoryAktivitas.deleteMany();
      await insertInChunks(uniqueHistory, 2500, (batch) =>
        tx.wipHistoryAktivitas.createMany({ data: batch })
      );
    }, TRANSACTION_CONFIG);

    return {
      success: true,
      count: uniqueHistory.length,
      message: `Berhasil mengunggah History Aktivitas WIP (${uniqueHistory.length.toLocaleString("id-ID")} baris).`,
    };
  }

  if (category === "kelengkapan") {
    const parsedRows = rawRows
      .map((row) => {
        const rowLabels = String(getExcelVal(row, ["row_labels", "row labels", "row label"]) || "").trim();
        const kodeBahan = String(
          getExcelVal(row, ["kode_bahan_alat_lainlain", "kodebahan", "kode_bahan", "kode_material", "kode"]) || ""
        ).trim();
        if (!rowLabels || !kodeBahan) return null;

        return {
          rowLabels,
          group: String(getExcelVal(row, ["group", "group_cost"]) || "").trim(),
          kodeBahan,
          deskripsiBahan:
            String(
              getExcelVal(row, ["deskripsi_bahan_alat_lainlain", "deskripsi_bahan", "deskripsi_material", "deskripsi"]) || ""
            ).trim() || null,
          satuanHasil: String(getExcelVal(row, ["satuan_hasil", "uom"]) || "").trim() || null,
          sumHasil: parseNum(getExcelVal(row, ["sum_of_hasil", "sum_hasil", "hasil"]), 0),
          sumResource: parseNum(
            getExcelVal(row, ["sum_of_resource_bahan_alat", "sum_resource", "resource", "quantity"]),
            0
          ),
          sumBiaya: parseNum(
            getExcelVal(row, ["sum_of_total_realisasi_biaya", "sum_biaya", "total_realisasi_biaya", "biaya", "cost"]),
            0
          ),
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    if (parsedRows.length === 0) {
      return {
        success: false,
        statusCode: 400,
        message: "Kolom wajib 'Row Labels' dan 'Kode Bahan/Alat/Lainlain' tidak ditemukan atau kosong.",
      };
    }

    await prisma.$transaction(async (tx) => {
      await tx.wipKelengkapan.deleteMany();
      await insertInChunks(parsedRows, 3000, (batch) =>
        tx.wipKelengkapan.createMany({ data: batch })
      );
    }, TRANSACTION_CONFIG);

    return {
      success: true,
      count: parsedRows.length,
      message: `Berhasil mengunggah Kelengkapan WIP (${parsedRows.length.toLocaleString("id-ID")} baris).`,
    };
  }

  if (category === "akum_bahan" || category === "akumbahan") {
    const masterSheets = await prisma.wipMasterSheet.findMany({ select: { lokasi: true } });
    if (masterSheets.length === 0) {
      return {
        success: false,
        statusCode: 400,
        message: "MasterSheet WIP belum tersedia. Unggah MasterSheet terlebih dahulu (Langkah 1).",
      };
    }

    const msSet = new Set(masterSheets.map((m) => m.lokasi));
    const parsedRows = rawRows
      .map((row) => {
        const lokasiCode = String(getExcelVal(row, ["lokasi"]) || "").trim();
        const kodeMaterial = String(getExcelVal(row, ["kode_material", "kode_bahan", "kode"]) || "").trim();
        if (!lokasiCode || !kodeMaterial || !msSet.has(lokasiCode)) return null;

        return {
          lokasi: lokasiCode,
          kodeMaterial,
          deskripsiMaterial: String(
            getExcelVal(row, ["deskripsi_material", "deskripsi_bahan", "deskripsi"]) || ""
          ).trim(),
          quantity: parseNum(getExcelVal(row, ["quantity", "qty", "jumlah"]), 0),
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    if (parsedRows.length === 0) {
      return {
        success: false,
        statusCode: 400,
        message: "Semua baris Akumulasi Bahan tidak cocok dengan MasterSheet WIP atau kosong.",
      };
    }

    await prisma.$transaction(async (tx) => {
      await tx.wipAkumBahan.deleteMany();
      await insertInChunks(parsedRows, 3000, (batch) =>
        tx.wipAkumBahan.createMany({ data: batch })
      );
    }, TRANSACTION_CONFIG);

    return {
      success: true,
      count: parsedRows.length,
      message: `Berhasil mengunggah Akumulasi Bahan WIP (${parsedRows.length.toLocaleString("id-ID")} baris).`,
    };
  }

  return {
    success: false,
    statusCode: 400,
    message: `Kategori WIP '${rawCategory}' tidak dikenal.`,
  };
}

export async function importHppCategory(
  rawCategory: string,
  rawRows: Record<string, unknown>[]
): Promise<ImportResult> {
  const category = normalizeCategory(rawCategory);
  let count = 0;

  if (category === "mastersheet") {
    const uniqueMap = new Map<string, {
      idMaster: string;
      lokasi: string;
      wilayah: string;
      jenisBibit: string;
      kelasBibit: string;
      status: string;
      tanggalRawat: Date;
      tanggalTanam: Date | null;
      tanggalForcingStandard: Date | null;
      tanggalRenForcing: Date | null;
      tanggalRealForcing: Date | null;
      tanggalSelesaiPanen: Date | null;
    }>();

    for (const row of rawRows) {
      const lokasi = limitStr(getExcelVal(row, ["lokasi", "kode_lokasi"]), 10);
      if (!lokasi) continue;

      const tanggalRawat = parseExcelDate(getExcelVal(row, ["tanggal_rawat", "tgl_rawat"])) || new Date();
      const rawatStr = tanggalRawat.toISOString().split("T")[0];
      const rawIdMaster = getExcelVal(row, ["id_master"]);
      const idMaster = limitStr(rawIdMaster || `${lokasi}_${rawatStr}`, 50);

      uniqueMap.set(idMaster, {
        idMaster,
        lokasi,
        wilayah: limitStr(getExcelVal(row, ["wilayah", "region"]), 10, "W01"),
        jenisBibit: limitStr(getExcelVal(row, ["jenis_bibit"]), 20, "-"),
        kelasBibit: limitStr(getExcelVal(row, ["kelas_bibit"]), 20, "-"),
        status: limitStr(getExcelVal(row, ["status"]), 10, "NSSC"),
        tanggalRawat,
        tanggalTanam: parseExcelDate(getExcelVal(row, ["tanggal_tanam"])),
        tanggalForcingStandard: parseExcelDate(getExcelVal(row, ["tanggal_forcing_standard"])),
        tanggalRenForcing: parseExcelDate(getExcelVal(row, ["tanggal_ren_forcing", "rencana_forcing"])),
        tanggalRealForcing: parseExcelDate(getExcelVal(row, ["tanggal_real_forcing", "real_forcing", "realisasi_forcing"])),
        tanggalSelesaiPanen: parseExcelDate(getExcelVal(row, ["tanggal_selesai_panen", "selesai_panen", "rencana_panen"])),
      });
    }

    if (uniqueMap.size === 0) {
      return {
        success: false,
        statusCode: 400,
        message: "Kolom wajib 'Lokasi' pada MasterSheet HPP tidak ditemukan atau kosong.",
      };
    }

    for (const item of uniqueMap.values()) {
      await prisma.hppMasterSheet.upsert({
        where: { idMaster: item.idMaster },
        update: {
          lokasi: item.lokasi,
          wilayah: item.wilayah,
          jenisBibit: item.jenisBibit,
          kelasBibit: item.kelasBibit,
          status: item.status,
          tanggalRawat: item.tanggalRawat,
          tanggalTanam: item.tanggalTanam,
          tanggalForcingStandard: item.tanggalForcingStandard,
          tanggalRenForcing: item.tanggalRenForcing,
          tanggalRealForcing: item.tanggalRealForcing,
          tanggalSelesaiPanen: item.tanggalSelesaiPanen,
        },
        create: item,
      });
      count++;
    }

    return {
      success: true,
      count,
      message: `Berhasil mengunggah MasterSheet HPP (${count.toLocaleString("id-ID")} baris).`,
    };
  }

  if (category === "budget") {
    const uniqueMap = new Map<string, {
      idBudget: string;
      group: string;
      status: string;
      periode: number;
      budget: number;
    }>();

    for (const row of rawRows) {
      const group = limitStr(getExcelVal(row, ["group", "group_cost"]), 10, "ZN01");
      const status = limitStr(getExcelVal(row, ["status", "status_lokasi"]), 10, "NSSC");
      const periode = Math.round(parseNum(getExcelVal(row, ["periode", "bulan"]), 1));
      const budget = parseNum(getExcelVal(row, ["budget", "anggaran", "total_budget"]), 0);
      const rawIdBudget = getExcelVal(row, ["id_budget"]);
      const idBudget = limitStr(rawIdBudget || `B_${group}_${status}_P${periode}`, 20);

      if (idBudget) {
        uniqueMap.set(idBudget, { idBudget, group, status, periode, budget });
      }
    }

    if (uniqueMap.size === 0) {
      return {
        success: false,
        statusCode: 400,
        message: "Data Budget HPP kosong atau format kolom tidak sesuai.",
      };
    }

    for (const item of uniqueMap.values()) {
      await prisma.hppBudget.upsert({
        where: { idBudget: item.idBudget },
        update: {
          group: item.group,
          status: item.status,
          periode: item.periode,
          budget: item.budget,
        },
        create: item,
      });
      count++;
    }

    return {
      success: true,
      count,
      message: `Berhasil mengunggah Data Budget HPP (${count.toLocaleString("id-ID")} baris).`,
    };
  }

  if (category === "lokasi") {
    const itemsToInsert: Array<{
      idLokasiHpp: string;
      idMaster: string;
      lokasi: string;
      wilayah: string;
      idBudget: string;
      periode: number;
      tahun: number;
      tanggalRawat: Date;
      status: string;
      jenisBibit: string;
      kelasBibit: string;
      qtyPanen: number;
      luasPanen: number;
      luasAktif: number;
      group: string;
      descGroup: string;
      jenisBiaya: string;
      biaya: number;
    }> = [];

    const timeKey = Date.now().toString(36);
    const providedIds = rawRows
      .map((r) => getExcelVal(r, ["id_lokasi_hpp"]))
      .filter(Boolean)
      .map((id) => limitStr(id, 20));

    const existingIdSet = new Set<string>();
    if (providedIds.length > 0) {
      const existing = await prisma.hppLokasi.findMany({
        where: { idLokasiHpp: { in: providedIds } },
        select: { idLokasiHpp: true },
      });
      existing.forEach((r) => existingIdSet.add(r.idLokasiHpp));
    }

    const knownLocationWilayah = new Map<string, string>();
    const [knownMasters, knownLokasis] = await Promise.all([
      prisma.hppMasterSheet.findMany({
        select: { lokasi: true, wilayah: true },
        where: { wilayah: { not: "" } },
      }),
      prisma.hppLokasi.findMany({
        select: { lokasi: true, wilayah: true },
        where: { wilayah: { not: null } },
        distinct: ["lokasi"],
      }),
    ]);

    for (const m of knownMasters) {
      if (m.lokasi && m.wilayah && m.wilayah !== "-") knownLocationWilayah.set(m.lokasi, m.wilayah);
    }
    for (const l of knownLokasis) {
      if (l.lokasi && l.wilayah && l.wilayah !== "-" && !knownLocationWilayah.has(l.lokasi)) {
        knownLocationWilayah.set(l.lokasi, l.wilayah);
      }
    }

    const masterSheetsNeeded = new Map<string, {
      idMaster: string;
      lokasi: string;
      wilayah: string;
      jenisBibit: string;
      kelasBibit: string;
      status: string;
      tanggalRawat: Date;
    }>();

    for (let i = 0; i < rawRows.length; i++) {
      const row = rawRows[i];
      const lokasi = limitStr(getExcelVal(row, ["lokasi", "kode_lokasi"]), 10);
      if (!lokasi) continue;

      const rawWilayah = getExcelVal(row, ["wilayah", "region", "area"]);
      const rowWilayah = rawWilayah ? limitStr(rawWilayah, 10) : "";
      const resolvedWilayah = rowWilayah || knownLocationWilayah.get(lokasi) || "-";
      if (rowWilayah && rowWilayah !== "-") knownLocationWilayah.set(lokasi, rowWilayah);

      const periode = Math.round(parseNum(getExcelVal(row, ["periode", "bulan"]), 1));
      const tahun = Math.round(parseNum(getExcelVal(row, ["tahun"]), new Date().getFullYear()));
      const tanggalRawat = parseExcelDate(getExcelVal(row, ["tanggal_rawat"])) || new Date();
      const rawatStr = tanggalRawat.toISOString().split("T")[0];
      const idMaster = limitStr(getExcelVal(row, ["id_master"]) || `${lokasi}_${rawatStr}`, 50);

      const status = limitStr(getExcelVal(row, ["status"]), 10, "NSSC");
      const jenisBibit = limitStr(getExcelVal(row, ["jenis_bibit"]), 20, "-");
      const kelasBibit = limitStr(getExcelVal(row, ["kelas_bibit"]), 20, "-");
      const group = limitStr(getExcelVal(row, ["group"]), 10, "ZN01");
      const descGroup = limitStr(getExcelVal(row, ["desc_group", "keterangan_group"]), 255, `Group ${group}`);

      const rawIdLokasiHpp = getExcelVal(row, ["id_lokasi_hpp"]);
      let idLokasiHpp = rawIdLokasiHpp ? limitStr(rawIdLokasiHpp, 20) : "";
      if (!idLokasiHpp || existingIdSet.has(idLokasiHpp)) {
        const randHex = Math.random().toString(36).substring(2, 5);
        idLokasiHpp = `LH_${timeKey}_${(i + 1).toString(36)}_${randHex}`.substring(0, 20);
      }
      existingIdSet.add(idLokasiHpp);

      masterSheetsNeeded.set(idMaster, {
        idMaster,
        lokasi,
        wilayah: resolvedWilayah,
        jenisBibit,
        kelasBibit,
        status,
        tanggalRawat,
      });

      const luasPanen = parseNum(getExcelVal(row, ["luas_panen"]), 0);
      itemsToInsert.push({
        idLokasiHpp,
        idMaster,
        lokasi,
        wilayah: resolvedWilayah,
        idBudget: limitStr(getExcelVal(row, ["id_budget"]), 20),
        periode,
        tahun,
        tanggalRawat,
        status,
        jenisBibit,
        kelasBibit,
        qtyPanen: parseNum(getExcelVal(row, ["qty_panen", "hasil_panen"]), 0),
        luasPanen,
        luasAktif: parseNum(getExcelVal(row, ["luas_aktif"]), luasPanen),
        group,
        descGroup,
        jenisBiaya: limitStr(getExcelVal(row, ["jenis_biaya", "kategori_biaya"]), 50, "Umum"),
        biaya: parseNum(getExcelVal(row, ["biaya", "total_biaya"]), 0),
      });
    }

    if (itemsToInsert.length === 0) {
      return {
        success: false,
        statusCode: 400,
        message: "Kolom wajib 'Lokasi' pada Data Lokasi HPP tidak ditemukan atau kosong.",
      };
    }

    for (const ms of masterSheetsNeeded.values()) {
      await prisma.hppMasterSheet.upsert({
        where: { idMaster: ms.idMaster },
        update: { ...(ms.wilayah !== "-" ? { wilayah: ms.wilayah } : {}) },
        create: ms,
      });
    }

    const budgetCache = new Map<string, string>();
    for (const item of itemsToInsert) {
      if (!item.idBudget) {
        const budgetKey = `${item.periode}_${item.group}_${item.status}`;
        if (budgetCache.has(budgetKey)) {
          item.idBudget = budgetCache.get(budgetKey)!;
        } else {
          const matched = await prisma.hppBudget.findFirst({
            where: { periode: item.periode, group: item.group, status: item.status },
          });
          const resolvedId =
            matched?.idBudget || limitStr(`B_AUTO_${item.group}_${item.status}_P${item.periode}`, 20);
          if (!matched) {
            await prisma.hppBudget.upsert({
              where: { idBudget: resolvedId },
              update: {},
              create: {
                idBudget: resolvedId,
                group: item.group,
                status: item.status,
                periode: item.periode,
                budget: 0,
              },
            });
          }
          budgetCache.set(budgetKey, resolvedId);
          item.idBudget = resolvedId;
        }
      } else if (!budgetCache.has(item.idBudget)) {
        const existingBudget = await prisma.hppBudget.findUnique({ where: { idBudget: item.idBudget } });
        if (!existingBudget) {
          await prisma.hppBudget.create({
            data: {
              idBudget: item.idBudget,
              group: item.group,
              status: item.status,
              periode: item.periode,
              budget: 0,
            },
          });
        }
        budgetCache.set(item.idBudget, item.idBudget);
      }
    }

    const targetPeriods = new Map<string, { periode: number; tahun: number }>();
    for (const item of itemsToInsert) {
      const key = `${item.tahun}_${item.periode}`;
      if (!targetPeriods.has(key)) {
        targetPeriods.set(key, { periode: item.periode, tahun: item.tahun });
      }
    }

    await prisma.$transaction(async (tx) => {
      for (const tp of targetPeriods.values()) {
        await tx.hppLokasi.deleteMany({ where: { periode: tp.periode, tahun: tp.tahun } });
      }
      await insertInChunks(itemsToInsert, 1000, async (batch) => {
        const res = await tx.hppLokasi.createMany({ data: batch });
        count += res.count;
      });
    }, { timeout: 60000 });

    return {
      success: true,
      count,
      message: `Berhasil mengunggah & menyinkronkan Data Lokasi HPP (${count.toLocaleString("id-ID")} baris).`,
    };
  }

  if (category === "aktivitas") {
    const itemsToInsert: Array<{
      idAktivitas: string;
      idMaster: string;
      lokasi: string;
      aktivitas: string;
      biaya: number;
      hasil: number;
      uom: string;
      group: string;
      tanggalMulaiRawat: Date | null;
      tanggalMulaiTanam: Date | null;
      tanggalForcingStandard: Date | null;
      rencanaForcing: Date | null;
      realForcing: Date | null;
      rencanaPanen: Date | null;
    }> = [];

    const timeKey = Date.now().toString(36);
    const providedIds = rawRows
      .map((r) => getExcelVal(r, ["id_aktivitas"]))
      .filter(Boolean)
      .map((id) => limitStr(id, 20));

    const existingIdSet = new Set<string>();
    if (providedIds.length > 0) {
      const existing = await prisma.hppAktivitas.findMany({
        where: { idAktivitas: { in: providedIds } },
        select: { idAktivitas: true },
      });
      existing.forEach((r) => existingIdSet.add(r.idAktivitas));
    }

    const masterSheetsNeeded = new Map<string, {
      idMaster: string;
      lokasi: string;
      wilayah: string;
      jenisBibit: string;
      kelasBibit: string;
      status: string;
      tanggalRawat: Date;
    }>();

    for (let i = 0; i < rawRows.length; i++) {
      const row = rawRows[i];
      const lokasi = limitStr(getExcelVal(row, ["lokasi", "kode_lokasi"]), 10);
      if (!lokasi) continue;

      const rawIdAktivitas = getExcelVal(row, ["id_aktivitas"]);
      let idAktivitas = rawIdAktivitas ? limitStr(rawIdAktivitas, 20) : "";
      if (!idAktivitas || existingIdSet.has(idAktivitas)) {
        const randHex = Math.random().toString(36).substring(2, 5);
        idAktivitas = `AC_${timeKey}_${(i + 1).toString(36)}_${randHex}`.substring(0, 20);
      }
      existingIdSet.add(idAktivitas);

      const tanggalMulaiRawat = parseExcelDate(getExcelVal(row, ["tanggal_mulai_rawat"]));
      const rawatStr = (tanggalMulaiRawat || new Date()).toISOString().split("T")[0];
      const idMaster = limitStr(getExcelVal(row, ["id_master"]) || `${lokasi}_${rawatStr}`, 50);

      masterSheetsNeeded.set(idMaster, {
        idMaster,
        lokasi,
        wilayah: "W01",
        jenisBibit: "-",
        kelasBibit: "-",
        status: "NSSC",
        tanggalRawat: tanggalMulaiRawat || new Date(),
      });

      itemsToInsert.push({
        idAktivitas,
        idMaster,
        lokasi,
        aktivitas: limitStr(getExcelVal(row, ["aktivitas", "nama_aktivitas", "pekerjaan"]), 100, "Aktivitas"),
        biaya: parseNum(getExcelVal(row, ["biaya"]), 0),
        hasil: parseNum(getExcelVal(row, ["hasil"]), 0),
        uom: limitStr(getExcelVal(row, ["uom", "satuan"]), 20, "Btg"),
        group: limitStr(getExcelVal(row, ["group"]), 10, "ZN01"),
        tanggalMulaiRawat,
        tanggalMulaiTanam: parseExcelDate(getExcelVal(row, ["tanggal_mulai_tanam"])),
        tanggalForcingStandard: parseExcelDate(getExcelVal(row, ["tanggal_forcing_standard"])),
        rencanaForcing: parseExcelDate(getExcelVal(row, ["rencana_forcing"])),
        realForcing: parseExcelDate(getExcelVal(row, ["real_forcing"])),
        rencanaPanen: parseExcelDate(getExcelVal(row, ["rencana_panen"])),
      });
    }

    if (itemsToInsert.length === 0) {
      return {
        success: false,
        statusCode: 400,
        message: "Kolom wajib 'lokasi' pada Data Aktivitas HPP tidak ditemukan atau kosong.",
      };
    }

    for (const ms of masterSheetsNeeded.values()) {
      await prisma.hppMasterSheet.upsert({
        where: { idMaster: ms.idMaster },
        update: {},
        create: ms,
      });
    }

    const incomingIdMasters = Array.from(new Set(itemsToInsert.map((item) => item.idMaster).filter(Boolean)));

    await prisma.$transaction(async (tx) => {
      await insertInChunks(incomingIdMasters, 1000, (batch) =>
        tx.hppAktivitas.deleteMany({ where: { idMaster: { in: batch } } })
      );
      await insertInChunks(itemsToInsert, 1000, async (batch) => {
        const res = await tx.hppAktivitas.createMany({ data: batch });
        count += res.count;
      });
    }, { timeout: 60000 });

    return {
      success: true,
      count,
      message: `Berhasil mengunggah & menyinkronkan Data Aktivitas HPP (${count.toLocaleString("id-ID")} baris).`,
    };
  }

  return {
    success: false,
    statusCode: 400,
    message: `Kategori HPP '${rawCategory}' tidak dikenal.`,
  };
}
