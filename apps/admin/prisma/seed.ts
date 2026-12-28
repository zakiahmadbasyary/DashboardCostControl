import { PrismaClient } from "../src/generated/prisma";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const hashedPassword = await bcrypt.hash("admin123", 10);

  const wipAccUrl = process.env.NEXT_PUBLIC_WIP_ACC_URL || process.env.NEXT_PUBLIC_WIP_URL || "http://localhost:3001";
  const hppUrl = process.env.NEXT_PUBLIC_HPP_PG1_URL || process.env.NEXT_PUBLIC_DASHBOARD_B_URL || "http://localhost:3003";
  const capexUrl = process.env.NEXT_PUBLIC_CAPEX_URL || "http://localhost:3002";
  const opexUrl = process.env.NEXT_PUBLIC_OPEX_URL || "http://localhost:3005";
  const irigasiUrl = process.env.NEXT_PUBLIC_IRIGASI_URL || "http://localhost:3006";
  const sulamUrl = process.env.NEXT_PUBLIC_SULAM_URL || "http://localhost:3007";
  const weedControlUrl = process.env.NEXT_PUBLIC_WEED_CONTROL_URL || "http://localhost:3008";
  const hargaMaterialUrl = process.env.NEXT_PUBLIC_HARGA_MATERIAL_URL || "http://localhost:3009";
  const pollPg1Url = process.env.NEXT_PUBLIC_POLL_PG1_URL || "http://localhost:3010";
  const otherCropBaseUrl = process.env.NEXT_PUBLIC_OTHER_CROP_URL || "http://localhost:3012";
  const bibitBaseUrl = process.env.NEXT_PUBLIC_BIBIT_URL || "http://localhost:3013";
  const nurseryUrl = process.env.NEXT_PUBLIC_NURSERY_URL || "http://localhost:3011";

  // 1. Seed Master Dashboards (14 Modul Dashboard sesuai Portal)
  const dashboards = [
    // Nanas
    {
      code: "wip",
      name: "Dashboard WIP (Cost Control)",
      adminUrl: `${wipAccUrl}/admin`,
      publicUrl: wipAccUrl,
      status: "ACTIVE",
    },
    {
      code: "hpp",
      name: "Dashboard HPP (Harga Pokok Produksi)",
      adminUrl: `${hppUrl}/admin`,
      publicUrl: hppUrl,
      status: "ACTIVE",
    },
    {
      code: "harga_material",
      name: "Dashboard Harga Material (Master Logistik)",
      adminUrl: `${hargaMaterialUrl}/admin`,
      publicUrl: hargaMaterialUrl,
      status: "ACTIVE",
    },
    {
      code: "weed_control",
      name: "Dashboard Weed Control (Pengendalian Gulma)",
      adminUrl: `${weedControlUrl}/admin`,
      publicUrl: weedControlUrl,
      status: "ACTIVE",
    },
    {
      code: "irigasi",
      name: "Dashboard Irigasi (Pengairan & Pump)",
      adminUrl: `${irigasiUrl}/admin`,
      publicUrl: irigasiUrl,
      status: "DEVELOPMENT",
    },
    {
      code: "sulam",
      name: "Dashboard Sulam (Pemeliharaan Tanaman)",
      adminUrl: `${sulamUrl}/admin`,
      publicUrl: sulamUrl,
      status: "ACTIVE",
    },
    // OtherCrop
    {
      code: "othercrop_wip",
      name: "Dashboard WIP OtherCrop",
      adminUrl: `${otherCropBaseUrl}/admin/wip`,
      publicUrl: `${otherCropBaseUrl}/wip`,
      status: "DEVELOPMENT",
    },
    {
      code: "othercrop_hpp",
      name: "Dashboard HPP OtherCrop",
      adminUrl: `${otherCropBaseUrl}/admin/hpp`,
      publicUrl: `${otherCropBaseUrl}/hpp`,
      status: "DEVELOPMENT",
    },
    {
      code: "othercrop_sulam",
      name: "Dashboard Sulam OtherCrop",
      adminUrl: `${otherCropBaseUrl}/admin/sulam`,
      publicUrl: `${otherCropBaseUrl}/sulam`,
      status: "DEVELOPMENT",
    },
    // Bibit
    {
      code: "bibit_sucker",
      name: "Dashboard Sucker (WIP & HPP Bibit Sucker)",
      adminUrl: `${bibitBaseUrl}/admin/sucker`,
      publicUrl: `${bibitBaseUrl}/sucker`,
      status: "DEVELOPMENT",
    },
    {
      code: "bibit_nursery",
      name: "Dashboard Nursery (WIP & HPP Nursery Bibit)",
      adminUrl: `${nurseryUrl}/admin`,
      publicUrl: nurseryUrl,
      status: "ACTIVE",
    },
    // Overhead
    {
      code: "capex",
      name: "Dashboard Capex (Capital Expenditure)",
      adminUrl: `${capexUrl}/admin/upload`,
      publicUrl: capexUrl,
      status: "ACTIVE",
    },
    {
      code: "opex",
      name: "Dashboard Opex (Operational Expenditure)",
      adminUrl: `${opexUrl}/admin`,
      publicUrl: opexUrl,
      status: "ACTIVE",
    },
    {
      code: "poll_pg1",
      name: "Dashboard Poll PG 1 (Armada & Transportasi)",
      adminUrl: `${pollPg1Url}/admin`,
      publicUrl: pollPg1Url,
      status: "DEVELOPMENT",
    },
  ];

  const dbDashboards: Record<string, any> = {};

  for (const dash of dashboards) {
    const created = await prisma.dashboard.upsert({
      where: { code: dash.code },
      update: {
        name: dash.name,
        adminUrl: dash.adminUrl,
        publicUrl: dash.publicUrl,
        status: dash.status,
      },
      create: dash,
    });
    dbDashboards[dash.code] = created;
  }

  // 2. Seed Super Admin User
  const superAdmin = await prisma.adminUser.upsert({
    where: { username: "admin" },
    update: {
      password: hashedPassword,
      role: "SUPER_ADMIN",
      status: "ACTIVE",
    },
    create: {
      name: "Super Administrator",
      username: "admin",
      email: "admin@ggf.co.id",
      password: hashedPassword,
      role: "SUPER_ADMIN",
      status: "ACTIVE",
    },
  });

  // 3. Seed Sample Normal Admin (WIP Only)
  const adminWip = await prisma.adminUser.upsert({
    where: { username: "admin_wip" },
    update: { password: hashedPassword, role: "ADMIN", status: "ACTIVE" },
    create: {
      name: "Admin WIP Cost Control",
      username: "admin_wip",
      email: "admin.wip@ggf.co.id",
      password: hashedPassword,
      role: "ADMIN",
      status: "ACTIVE",
    },
  });

  await prisma.userDashboardAccess.upsert({
    where: {
      userId_dashboardId: {
        userId: adminWip.id,
        dashboardId: dbDashboards["wip"].id,
      },
    },
    update: {},
    create: {
      userId: adminWip.id,
      dashboardId: dbDashboards["wip"].id,
    },
  });

  // 4. Seed Sample Normal Admin (Dashboard A & B Only)
  const adminOps = await prisma.adminUser.upsert({
    where: { username: "admin_ops" },
    update: { password: hashedPassword, role: "ADMIN", status: "ACTIVE" },
    create: {
      name: "Admin Ops & Logistik",
      username: "admin_ops",
      email: "admin.ops@ggf.co.id",
      password: hashedPassword,
      role: "ADMIN",
      status: "ACTIVE",
    },
  });

  for (const code of ["hpp", "capex"]) {
    await prisma.userDashboardAccess.upsert({
      where: {
        userId_dashboardId: {
          userId: adminOps.id,
          dashboardId: dbDashboards[code].id,
        },
      },
      update: {},
      create: {
        userId: adminOps.id,
        dashboardId: dbDashboards[code].id,
      },
    });
  }

  console.log("Seeding Admin Pusat berhasil:");
  console.log("- Super Admin:", superAdmin.username);
  console.log("- Admin WIP:", adminWip.username);
  console.log("- Admin Ops:", adminOps.username);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
