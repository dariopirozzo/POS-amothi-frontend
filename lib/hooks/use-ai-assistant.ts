"use client";

import { useMutation } from "@tanstack/react-query";

import { askAssistant } from "@/lib/api";

export function useAskAssistant() {
  return useMutation({
    mutationFn: (question: string) => askAssistant(question),
  });
}
