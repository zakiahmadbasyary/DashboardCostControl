import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import * as path from "path";
import { importHppCategory, importWipCategory } from "@/services/nurseryImportServer";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024;

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const scope = String(formData.get("scope") || "wip").toLowerCase().trim();
    const category = String(formData.get("category") || "").toLowerCase().trim();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ success: false, message: "File wajib diunggah." }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { success: false, message: "Ukuran file melebihi batas maksimal 50 MB." },
        { status: 400 }
      );
    }

    const fileExt = path.extname(file.name).toLowerCase();
    if (![".xlsx", ".xls", ".csv"].includes(fileExt)) {
      return NextResponse.json(
        { success: false, message: "Format file tidak didukung. Gunakan .xlsx, .xls, atau .csv." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const workbook = XLSX.read(buffer, { type: "buffer", dense: true });
    const firstSheetName = workbook.SheetNames[0];

    if (!firstSheetName) {
      return NextResponse.json(
        { success: false, message: "File Excel kosong atau tidak memiliki sheet." },
        { status: 400 }
      );
    }

    const sheet = workbook.Sheets[firstSheetName];
    const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);

    if (rawRows.length === 0) {
      return NextResponse.json(
        { success: false, message: "File Excel tidak memiliki baris data." },
        { status: 400 }
      );
    }

    const result =
      scope === "hpp"
        ? await importHppCategory(category, rawRows)
        : await importWipCategory(category, rawRows);

    return NextResponse.json(
      {
        success: result.success,
        message: result.message,
        count: result.count ?? 0,
        totalRows: rawRows.length,
      },
      { status: result.statusCode || (result.success ? 200 : 400) }
    );
  } catch (error: unknown) {
    console.error("Error in Nursery upload API:", error);
    const msg = error instanceof Error ? error.message : String(error);
    let userMessage = "Gagal memproses import data. Silakan periksa format file Anda.";
    if (msg.toLowerCase().includes("timeout") || msg.toLowerCase().includes("timed out")) {
      userMessage = "Proses penyimpanan melebihi batas waktu (Database Timeout).";
    } else if (msg.toLowerCase().includes("unique constraint") || msg.toLowerCase().includes("duplicate key")) {
      userMessage = `Terdapat duplikasi data pada kolom unik: ${msg}`;
    }
    return NextResponse.json({ success: false, message: userMessage }, { status: 500 });
  }
}
