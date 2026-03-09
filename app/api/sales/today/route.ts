import { NextResponse } from "next/server";

import { getTodaySalesSummary } from "@/app/api/_mock/data";

export async function GET() {
  return NextResponse.json(getTodaySalesSummary());
}
