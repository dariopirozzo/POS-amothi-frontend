import { NextResponse } from "next/server";

import { createProductRecord, listProducts } from "@/app/api/_mock/data";
import { type Product } from "@/lib/api";

export async function GET() {
  return NextResponse.json(listProducts());
}

export async function POST(request: Request) {
  const payload = (await request.json()) as Omit<Product, "id">;
  const created = createProductRecord(payload);

  return NextResponse.json(created, { status: 201 });
}
