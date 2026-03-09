import { apiRequest } from "@/lib/api/client";
import { type AiMessage } from "@/lib/api/types";

export function askAssistant(question: string) {
  return apiRequest<AiMessage>("/ai-assistant", {
    method: "POST",
    body: {
      question,
      provider: "openai",
    },
  });
}
