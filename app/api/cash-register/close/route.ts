import { NextResponse } from "next/server";

import { closeCash } from "@/app/api/_mock/data";

export async function POST(request: Request) {
  const body = (await request.json()) as { actualCash?: number };
  const actualCash = Number(body.actualCash ?? 0);

  return NextResponse.json(closeCash(actualCash));
}
