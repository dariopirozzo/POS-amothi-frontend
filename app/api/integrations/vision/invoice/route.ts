import { NextResponse } from "next/server";

import { mockVisionInvoice } from "@/app/api/_mock/data";

export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get("file");

  if (!file || !(file instanceof File)) {
    return NextResponse.json({ message: "file is required" }, { status: 400 });
  }

  return NextResponse.json(mockVisionInvoice(file.name));
}
