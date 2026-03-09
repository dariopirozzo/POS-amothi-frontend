import { NextResponse } from "next/server";

import { getSalesByDaySummary } from "@/app/api/_mock/data";

export async function GET() {
  return NextResponse.json(getSalesByDaySummary());
}
