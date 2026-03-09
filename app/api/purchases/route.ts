import { NextResponse } from "next/server";

import { registerPurchase } from "@/app/api/_mock/data";
import { type CreatePurchaseInput } from "@/lib/api";

export async function POST(request: Request) {
  const payload = (await request.json()) as CreatePurchaseInput;

  return NextResponse.json(registerPurchase(payload), { status: 201 });
}
