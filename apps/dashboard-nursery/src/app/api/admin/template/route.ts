import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const WIP_TEMPLATES: Record<string, string> = {
  mastersheet: "mastersheet.xlsx",
  sbt: "DataSBT.xlsx",
  lokasi: "DataLokasi.xlsx",
  aktivitas: "DataAktivitas.xlsx",
  history_aktivitas: "historyAktivitas.xlsx",
  historyaktivitas: "historyAktivitas.xlsx",
  kelengkapan: "kelengkapan.xlsx",
  akum_bahan: "akumBahan.xlsx",
  akumbahan: "akumBahan.xlsx",
};

const HPP_TEMPLATES: Record<string, string> = {
  mastersheet: "mastersheet_template.xlsx",
  budget: "data_budget_template.xlsx",
  lokasi: "data_lokasi_template.xlsx",
  aktivitas: "data_aktivitas_template.xlsx",
};

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const scope = String(searchParams.get("scope") || "wip").toLowerCase().trim();
    const category = String(searchParams.get("category") || "").toLowerCase().trim();

    const map = scope === "hpp" ? HPP_TEMPLATES : WIP_TEMPLATES;
    const filename = map[category];

    if (!filename) {
      return NextResponse.json(
        { success: false, message: `Template '${category}' pada modul '${scope}' tidak dikenal.` },
        { status: 400 }
      );
    }

    const folder = scope === "hpp" ? "hpp" : "wip";
    const filePath = path.join(process.cwd(), "public", "templates", folder, filename);

    if (!fs.existsSync(filePath)) {
      return NextResponse.json(
        { success: false, message: `File template ${filename} tidak ditemukan.` },
        { status: 404 }
      );
    }

    const fileBuffer = fs.readFileSync(filePath);

    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Error serving Nursery template:", error);
    return NextResponse.json(
      { success: false, message: `Gagal mengunduh template: ${message}` },
      { status: 500 }
    );
  }
}
