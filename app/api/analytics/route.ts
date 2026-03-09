import { NextResponse } from "next/server";

import { getAnalyticsSummary } from "@/app/api/_mock/data";

export async function GET() {
  return NextResponse.json(getAnalyticsSummary());
}
