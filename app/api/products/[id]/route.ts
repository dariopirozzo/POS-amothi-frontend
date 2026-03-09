import { NextResponse } from "next/server";

import { removeProductRecord, updateProductRecord } from "@/app/api/_mock/data";
import { type Product } from "@/lib/api";

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const payload = (await request.json()) as Partial<Omit<Product, "id">>;
  const updated = updateProductRecord(id, payload);

  if (!updated) {
    return NextResponse.json({ message: "Product not found" }, { status: 404 });
  }

  return NextResponse.json(updated);
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const removed = removeProductRecord(id);

  if (!removed) {
    return NextResponse.json({ message: "Product not found" }, { status: 404 });
  }

  return new Response(null, { status: 204 });
}
