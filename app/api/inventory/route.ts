import { NextResponse } from "next/server";

import { getInventorySummary } from "@/app/api/_mock/data";

export async function GET() {
  return NextResponse.json(getInventorySummary());
}
