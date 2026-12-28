import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const budgets = await prisma.hppBudget.findMany({
      select: {
        idBudget: true,
        group: true,
        status: true,
        periode: true,
        budget: true,
      },
      orderBy: { idBudget: "asc" },
    });

    return NextResponse.json({
      status: "success",
      budgets,
    });
  } catch (error: unknown) {
    console.error(
      "Error fetching Nursery HPP summary:",
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      { status: "error", message: "Gagal mengambil ringkasan data HPP" },
      { status: 500 }
    );
  }
}
