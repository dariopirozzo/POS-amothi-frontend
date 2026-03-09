import { NextResponse } from "next/server";

import { createSaleRecord } from "@/app/api/_mock/data";
import { type CreateSaleInput } from "@/lib/api";

export async function POST(request: Request) {
  const payload = (await request.json()) as CreateSaleInput;
  const result = createSaleRecord(payload);

  return NextResponse.json(result, { status: 201 });
}
