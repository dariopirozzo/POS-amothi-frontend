import { NextResponse } from "next/server";

import { openCash } from "@/app/api/_mock/data";

export async function POST() {
  return NextResponse.json(openCash());
}
