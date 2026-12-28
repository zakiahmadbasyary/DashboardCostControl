import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const latestLokasiHpp = await prisma.hppLokasi.findFirst({
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    });

    return NextResponse.json({
      success: true,
      lastUpdated: latestLokasiHpp?.createdAt ? latestLokasiHpp.createdAt.toISOString() : null,
    });
  } catch (error: unknown) {
    console.error(
      "Error fetching Nursery HPP last update:",
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json({ success: false, lastUpdated: null }, { status: 500 });
  }
}
