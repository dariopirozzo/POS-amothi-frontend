import { NextResponse } from "next/server";

import { answerWithMockOpenAI } from "@/app/api/_mock/data";

export async function POST(request: Request) {
  const payload = (await request.json()) as {
    question?: string;
    provider?: string;
  };

  const question = payload.question ?? "";

  if (!question.trim()) {
    return NextResponse.json({ message: "question is required" }, { status: 400 });
  }

  return NextResponse.json(answerWithMockOpenAI(question));
}
