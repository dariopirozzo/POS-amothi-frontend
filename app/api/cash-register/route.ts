import { NextResponse } from "next/server";

import { readCashStatus } from "@/app/api/_mock/data";

export async function GET() {
  return NextResponse.json(readCashStatus());
}
