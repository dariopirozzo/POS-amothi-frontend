import { NextResponse } from "next/server";

import { getProfitMarginsSummary } from "@/app/api/_mock/data";

export async function GET() {
  return NextResponse.json(getProfitMarginsSummary());
}
