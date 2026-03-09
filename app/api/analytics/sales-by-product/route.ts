import { NextResponse } from "next/server";

import { getSalesByProductSummary } from "@/app/api/_mock/data";

export async function GET() {
  return NextResponse.json(getSalesByProductSummary());
}
