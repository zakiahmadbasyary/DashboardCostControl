import { PrismaClient } from "../src/generated/client";

const prisma = new PrismaClient();

function toExcelSerial(year: number, month: number, day: number): number {
  const utcMs = Date.UTC(year, month - 1, day);
  return Math.floor(utcMs / 86400000) + 25569;
}

async function main() {
  console.log("Mulai seeding data dummy Dashboard Nursery (WIP + HPP)...");

  // 1. Bersihkan data lama dengan urutan relasi yang aman
  await prisma.$transaction([
    prisma.wipAkumBahan.deleteMany(),
    prisma.wipAktivitas.deleteMany(),
    prisma.wipLokasi.deleteMany(),
    prisma.wipHistoryAktivitas.deleteMany(),
    prisma.wipKelengkapan.deleteMany(),
    prisma.wipSbt.deleteMany(),
    prisma.wipMasterSheet.deleteMany(),
    prisma.hppAktivitas.deleteMany(),
    prisma.hppLokasi.deleteMany(),
    prisma.hppBudget.deleteMany(),
    prisma.hppMasterSheet.deleteMany(),
  ]);

  // ============================================================================
  // A. DATA DUMMY WIP NURSERY (6 Lokasi Nursery realistis + Histori multi-bulan)
  // ============================================================================
  const wipLocations = [
    {
      lokasi: "NRS01A",
      wilayah: "AW01",
      luas: 3.2,
      kodeBibit: "NSGP3N01",
      jenisBibit: "Nursery",
      kelasBibit: "Besar",
      status: "NSFC",
      umur: 7,
      pupuk: "Kompos",
      startYear: 2026,
      startMonth: 6, // Jun - Des 2026 (7 bulan)
    },
    {
      lokasi: "NRS02B",
      wilayah: "AW02",
      luas: 2.8,
      kodeBibit: "NSGP3N02",
      jenisBibit: "Nursery",
      kelasBibit: "Sedang",
      status: "NSFC",
      umur: 6,
      pupuk: "Kompos",
      startYear: 2026,
      startMonth: 7, // Jul - Des 2026 (6 bulan)
    },
    {
      lokasi: "NRS03C",
      wilayah: "AW01",
      luas: 2.4,
      kodeBibit: "NSGP3N03",
      jenisBibit: "Nursery",
      kelasBibit: "Besar",
      status: "NSSC",
      umur: 5,
      pupuk: "Tanpa Kompos",
      startYear: 2026,
      startMonth: 8, // Agu - Des 2026 (5 bulan)
    },
    {
      lokasi: "NRS04D",
      wilayah: "AW03",
      luas: 3.5,
      kodeBibit: "NSGP3N04",
      jenisBibit: "Nursery",
      kelasBibit: "Sedang",
      status: "NSFC",
      umur: 4,
      pupuk: "Kompos",
      startYear: 2026,
      startMonth: 9, // Sep - Des 2026 (4 bulan)
    },
    {
      lokasi: "NRS05E",
      wilayah: "AW04",
      luas: 2.1,
      kodeBibit: "NSGP3N05",
      jenisBibit: "Nursery",
      kelasBibit: "Kecil",
      status: "NSSC",
      umur: 3,
      pupuk: "Tanpa Kompos",
      startYear: 2026,
      startMonth: 10, // Okt - Des 2026 (3 bulan)
    },
    {
      lokasi: "NRS06F",
      wilayah: "AW02",
      luas: 1.9,
      kodeBibit: "NSGP3N06",
      jenisBibit: "Nursery",
      kelasBibit: "Sedang",
      status: "NSFC",
      umur: 2,
      pupuk: "Kompos",
      startYear: 2026,
      startMonth: 11, // Nov - Des 2026 (2 bulan)
    },
  ];

  await prisma.wipMasterSheet.createMany({
    data: wipLocations.map((l) => ({
      lokasi: l.lokasi,
      wilayah: l.wilayah,
      luas: l.luas,
      kodeBibit: l.kodeBibit,
      jenisBibit: l.jenisBibit,
      kelasBibit: l.kelasBibit,
    })),
  });

  const wipGroupDefs = [
    {
      gc: "ZN01",
      ket: "Land Preparation",
      sbtPerHa: 14_500_000,
      baseCostHa: 13_800_000,
      aktCode: "1113111511",
      aktName: "Bajak & Pengolahan Bedengan Nursery",
      matCode: "MAT-KMP-01",
      matName: "Kompos Organik Bedengan",
      uom: "HA",
    },
    {
      gc: "ZN02",
      ket: "Seedling Allocation",
      sbtPerHa: 11_000_000,
      baseCostHa: 10_600_000,
      aktCode: "1113121010",
      aktName: "Seleksi & Distribusi Bibit Induk Nursery",
      matCode: "MAT-BIB-02",
      matName: "Tray & Media Tanam Bibit",
      uom: "BTG",
    },
    {
      gc: "ZN03",
      ket: "Planting",
      sbtPerHa: 9_500_000,
      baseCostHa: 9_200_000,
      aktCode: "1113131120",
      aktName: "Penanaman Bibit Nursery",
      matCode: "MAT-MLC-03",
      matName: "Mulsa & Penutup Bedengan",
      uom: "HA",
    },
    {
      gc: "ZN05",
      ket: "Fertilization",
      sbtPerHa: 12_800_000,
      perAgeHa: 1_900_000,
      aktCode: "1113151201",
      aktName: "Pemupukan NPK & Mikro Bibit Nursery",
      matCode: "MAT-NPK-05",
      matName: "Pupuk NPK 16-16-16 Granul",
      uom: "KG",
    },
    {
      gc: "ZN06",
      ket: "Weed Control",
      sbtPerHa: 6_200_000,
      perAgeHa: 950_000,
      aktCode: "1113161044",
      aktName: "Penyiangan Gulma & Herbisida Selektif",
      matCode: "MAT-HRB-06",
      matName: "Herbisida Selektif Nursery",
      uom: "LTR",
    },
    {
      gc: "ZN07",
      ket: "Plant Pest Control",
      sbtPerHa: 5_400_000,
      perAgeHa: 800_000,
      aktCode: "1113171088",
      aktName: "Penyemprotan Fungisida & Insektisida",
      matCode: "MAT-FNG-07",
      matName: "Fungisida Sistemik Nursery",
      uom: "LTR",
    },
    {
      gc: "ZN13",
      ket: "Sprinkle/Irrigation",
      sbtPerHa: 4_800_000,
      perAgeHa: 720_000,
      aktCode: "1113231009",
      aktName: "Operasional Irigasi & Pengairan Sprinkler",
      matCode: "MAT-IRG-13",
      matName: "BBM Pompa & Perawatan Nozzle",
      uom: "JAM",
    },
    {
      gc: "ZW01",
      ket: "Indirect Nursery Overhead",
      sbtPerHa: 4_500_000,
      perAgeHa: 650_000,
      aktCode: "1114011001",
      aktName: "Supervisi Mandor & Overhead Area Nursery",
      matCode: "MAT-OVH-99",
      matName: "Perlengkapan Lapangan Mandor",
      uom: "HOK",
    },
  ];

  const sbtRows: Array<{
    kodeSbt: string;
    nilaiSbt: number;
    status: string;
    pupuk: string;
    jenis: string;
    kelas: string;
    groupCost: string;
    umur: number;
  }> = [];
  const sbtSet = new Set<string>();

  const lokasiRows: Array<{
    lokasi: string;
    status: string;
    kodeSbt: string;
    umur: number;
    groupCost: string;
    keteranganGroupCost: string;
    cost: number;
    pupuk: string;
  }> = [];

  const aktivitasRows: Array<{
    lokasi: string;
    kode: string;
    aktivitas: string;
    groupCost: string;
    keteranganGroupCost: string;
    biaya: number;
  }> = [];

  const historyRows: Array<{
    rowLabels: string;
    tanggalRealisasi: number;
    lokasi: string;
    kodeAktifitas: string;
    deskripsi: string;
    actCostGroup: string;
    satuanHasil: string;
    costCharge: number;
    hasilCharge: number;
    costMaterial: number;
    hasilMaterial: number;
    costUpah: number;
    hasilUpah: number;
    costTotal: number;
    hasilTotal: number;
  }> = [];

  const kelengkapanRows: Array<{
    rowLabels: string;
    group: string;
    kodeBahan: string;
    deskripsiBahan: string;
    satuanHasil: string;
    sumHasil: number;
    sumResource: number;
    sumBiaya: number;
  }> = [];

  const akumBahanRows: Array<{
    lokasi: string;
    kodeMaterial: string;
    deskripsiMaterial: string;
    quantity: number;
  }> = [];

  for (let locIdx = 0; locIdx < wipLocations.length; locIdx++) {
    const loc = wipLocations[locIdx];
    const varianceFactor = 0.92 + (locIdx % 3) * 0.08;

    for (const g of wipGroupDefs) {
      const kodeSbt = `NRS_${loc.status}_${g.gc}_U${loc.umur}`;
      if (!sbtSet.has(kodeSbt)) {
        sbtSet.add(kodeSbt);
        sbtRows.push({
          kodeSbt,
          nilaiSbt: g.sbtPerHa,
          status: loc.status,
          pupuk: loc.pupuk,
          jenis: loc.jenisBibit,
          kelas: loc.kelasBibit,
          groupCost: g.gc,
          umur: loc.umur,
        });
      }

      const targetCostHa = g.baseCostHa
        ? Math.round(g.baseCostHa * varianceFactor)
        : Math.round((g.perAgeHa || 1_000_000) * loc.umur * varianceFactor);
      const totalGroupCost = Math.round(targetCostHa * loc.luas);

      lokasiRows.push({
        lokasi: loc.lokasi,
        status: loc.status,
        kodeSbt,
        umur: loc.umur,
        groupCost: g.gc,
        keteranganGroupCost: g.ket,
        cost: totalGroupCost,
        pupuk: loc.pupuk,
      });

      aktivitasRows.push({
        lokasi: loc.lokasi,
        kode: g.aktCode,
        aktivitas: g.aktName,
        groupCost: g.gc,
        keteranganGroupCost: g.ket,
        biaya: totalGroupCost,
      });

      akumBahanRows.push({
        lokasi: loc.lokasi,
        kodeMaterial: g.matCode,
        deskripsiMaterial: g.matName,
        quantity: Math.round(loc.luas * (40 + loc.umur * 15)),
      });

      // Pecah biaya ke histori bulanan dari bulan tanam hingga Desember 2026
      // ZN01-ZN03 terjadi di 1-2 bulan awal; ZN05-ZW01 berjalan tiap bulan
      const isInitialStage = g.gc === "ZN01" || g.gc === "ZN02" || g.gc === "ZN03";
      const activeMonthsCount = isInitialStage ? 1 : loc.umur;

      for (let mOffset = 0; mOffset < activeMonthsCount; mOffset++) {
        const month = loc.startMonth + mOffset;
        const day = 10 + ((locIdx * 3 + mOffset) % 15);
        const serial = toExcelSerial(loc.startYear, month, day);
        const weight = isInitialStage ? 1 : (0.7 + mOffset * 0.12);
        const sumWeights = isInitialStage
          ? 1
          : Array.from({ length: activeMonthsCount }, (_, i) => 0.7 + i * 0.12).reduce(
              (a, b) => a + b,
              0
            );
        const monthCost = Math.round((totalGroupCost * weight) / sumWeights);
        const chargeCost = Math.round(monthCost * 0.25);
        const materialCost = Math.round(monthCost * 0.48);
        const upahCost = monthCost - chargeCost - materialCost;
        const rowLabels = `${serial}${g.aktCode}${loc.lokasi}${g.gc}`;

        historyRows.push({
          rowLabels,
          tanggalRealisasi: serial,
          lokasi: loc.lokasi,
          kodeAktifitas: g.aktCode,
          deskripsi: g.aktName,
          actCostGroup: g.gc,
          satuanHasil: g.uom,
          costCharge: chargeCost,
          hasilCharge: loc.luas,
          costMaterial: materialCost,
          hasilMaterial: loc.luas,
          costUpah: upahCost,
          hasilUpah: loc.luas,
          costTotal: monthCost,
          hasilTotal: loc.luas,
        });

        kelengkapanRows.push(
          {
            rowLabels,
            group: "Material",
            kodeBahan: g.matCode,
            deskripsiBahan: g.matName,
            satuanHasil: g.uom,
            sumHasil: loc.luas,
            sumResource: Math.round(loc.luas * 25),
            sumBiaya: materialCost,
          },
          {
            rowLabels,
            group: "Labour",
            kodeBahan: `TK-${g.gc}`,
            deskripsiBahan: "Tenaga Kerja Perawatan Nursery",
            satuanHasil: "HOK",
            sumHasil: loc.luas,
            sumResource: Math.round(loc.luas * 8),
            sumBiaya: upahCost,
          }
        );
      }
    }
  }

  await prisma.wipSbt.createMany({ data: sbtRows });
  await prisma.wipLokasi.createMany({ data: lokasiRows });
  await prisma.wipAktivitas.createMany({ data: aktivitasRows });
  await prisma.wipHistoryAktivitas.createMany({ data: historyRows });
  await prisma.wipKelengkapan.createMany({ data: kelengkapanRows });
  await prisma.wipAkumBahan.createMany({ data: akumBahanRows });

  // ============================================================================
  // B. DATA DUMMY HPP NURSERY (Periode Jul - Des 2026, siap tampil langsung)
  // ============================================================================
  const hppMasterRows = [
    {
      idMaster: "NRS01A_2026-01",
      lokasi: "NRS01A",
      wilayah: "W01",
      jenisBibit: "Nursery",
      kelasBibit: "Besar",
      status: "NSSC",
      tanggalRawat: new Date("2026-01-15"),
      tanggalTanam: new Date("2026-01-22"),
      tanggalSelesaiPanen: new Date("2026-12-18"),
    },
    {
      idMaster: "NRS02B_2026-02",
      lokasi: "NRS02B",
      wilayah: "W02",
      jenisBibit: "Nursery",
      kelasBibit: "Sedang",
      status: "NSFC",
      tanggalRawat: new Date("2026-02-10"),
      tanggalTanam: new Date("2026-02-18"),
      tanggalSelesaiPanen: new Date("2026-12-20"),
    },
    {
      idMaster: "NRS03C_2026-03",
      lokasi: "NRS03C",
      wilayah: "W03",
      jenisBibit: "Nursery",
      kelasBibit: "Besar",
      status: "NSSC",
      tanggalRawat: new Date("2026-03-05"),
      tanggalTanam: new Date("2026-03-14"),
      tanggalSelesaiPanen: new Date("2026-12-22"),
    },
    {
      idMaster: "NRS04D_2026-04",
      lokasi: "NRS04D",
      wilayah: "W04",
      jenisBibit: "Nursery",
      kelasBibit: "Sedang",
      status: "NSFC",
      tanggalRawat: new Date("2026-04-08"),
      tanggalTanam: new Date("2026-04-16"),
      tanggalSelesaiPanen: new Date("2026-11-25"),
    },
    {
      idMaster: "NRS05E_2026-05",
      lokasi: "NRS05E",
      wilayah: "W05",
      jenisBibit: "Nursery",
      kelasBibit: "Kecil",
      status: "NSSC",
      tanggalRawat: new Date("2026-05-12"),
      tanggalTanam: new Date("2026-05-20"),
      tanggalSelesaiPanen: new Date("2026-12-24"),
    },
  ];

  await prisma.hppMasterSheet.createMany({ data: hppMasterRows });

  const hppGroups = [
    { group: "ZN01", descGroup: "Land Preparation", baseRpHa: 13_500_000, budgetHa: 14_000_000 },
    { group: "ZN02", descGroup: "Seedling Allocation", baseRpHa: 10_800_000, budgetHa: 11_200_000 },
    { group: "ZN03", descGroup: "Planting", baseRpHa: 9_200_000, budgetHa: 9_500_000 },
    { group: "ZN05", descGroup: "Fertilization", baseRpHa: 11_900_000, budgetHa: 12_500_000 },
    { group: "ZN06", descGroup: "Weed Control", baseRpHa: 5_800_000, budgetHa: 6_200_000 },
    { group: "ZW01", descGroup: "Indirect Nursery Overhead", baseRpHa: 4_300_000, budgetHa: 4_500_000 },
  ];

  const budgetRows: Array<{
    idBudget: string;
    group: string;
    status: string;
    periode: number;
    budget: number;
  }> = [];

  for (let periode = 7; periode <= 12; periode++) {
    for (const status of ["NSSC", "NSFC"]) {
      for (const g of hppGroups) {
        budgetRows.push({
          idBudget: `B_${g.group}_${status}_P${periode}`,
          group: g.group,
          status,
          periode,
          budget: Math.round(g.budgetHa * 2.5),
        });
      }
    }
  }
  await prisma.hppBudget.createMany({ data: budgetRows });

  const hppLokasiRows: Array<{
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

  const hppAktivitasRows: Array<{
    idAktivitas: string;
    idMaster: string;
    lokasi: string;
    tanggalMulaiRawat: Date;
    tanggalMulaiTanam: Date;
    rencanaPanen: Date;
    aktivitas: string;
    biaya: number;
    hasil: number;
    uom: string;
    group: string;
  }> = [];

  let lhSeq = 1;
  let acSeq = 1;

  for (let idx = 0; idx < hppMasterRows.length; idx++) {
    const ms = hppMasterRows[idx];
    const luasAktif = 2.4 + (idx % 3) * 0.4;
    const luasPanen = luasAktif; // 100% selesai panen bibit
    const qtyPanen = Math.round(luasPanen * (38_000 + idx * 2_500)); // jumlah batang/kg output bibit

    // Seed untuk periode Jul..Des 2026 agar chart Trend HPP bulanan & Desember terisi penuh
    for (let periode = 7; periode <= 12; periode++) {
      const monthFactor = 0.88 + (periode - 7) * 0.04 + idx * 0.03;

      for (const g of hppGroups) {
        hppLokasiRows.push({
          idLokasiHpp: `LH_${lhSeq++}`,
          idMaster: ms.idMaster,
          lokasi: ms.lokasi,
          wilayah: ms.wilayah,
          idBudget: `B_${g.group}_${ms.status}_P${periode}`,
          periode,
          tahun: 2026,
          tanggalRawat: ms.tanggalRawat,
          status: ms.status,
          jenisBibit: ms.jenisBibit,
          kelasBibit: ms.kelasBibit,
          qtyPanen,
          luasPanen,
          luasAktif,
          group: g.group,
          descGroup: g.descGroup,
          jenisBiaya: g.group === "ZW01" ? "Overhead" : "Bahan & Tenaga",
          biaya: Math.round(g.baseRpHa * luasPanen * monthFactor * 0.2),
        });
      }
    }

    for (const g of hppGroups) {
      hppAktivitasRows.push({
        idAktivitas: `AC_${acSeq++}`,
        idMaster: ms.idMaster,
        lokasi: ms.lokasi,
        tanggalMulaiRawat: ms.tanggalRawat,
        tanggalMulaiTanam: ms.tanggalTanam,
        rencanaPanen: ms.tanggalSelesaiPanen,
        aktivitas: `${g.descGroup} Bibit Nursery`,
        biaya: Math.round(g.baseRpHa * luasPanen),
        hasil: qtyPanen,
        uom: "Btg",
        group: g.group,
      });
    }
  }

  await prisma.hppLokasi.createMany({ data: hppLokasiRows });
  await prisma.hppAktivitas.createMany({ data: hppAktivitasRows });

  console.log("Seeding dummy Nursery selesai:");
  console.log(`- WIP MasterSheet: ${wipLocations.length} lokasi`);
  console.log(`- WIP Lokasi: ${lokasiRows.length} baris`);
  console.log(`- WIP History Aktivitas: ${historyRows.length} baris`);
  console.log(`- HPP MasterSheet: ${hppMasterRows.length} lokasi`);
  console.log(`- HPP Lokasi: ${hppLokasiRows.length} baris`);
  console.log(`- HPP Aktivitas: ${hppAktivitasRows.length} baris`);
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
