"use client";

import { Bot, SendHorizontal, User } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAskAssistant } from "@/lib/hooks/use-ai-assistant";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

const SUGGESTIONS = [
  "Which product sells the most?",
  "What are today's sales?",
  "Which product has the highest profit?",
];

export function ChatInterface() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "seed",
      role: "assistant",
      content: "Hi, I can help with sales, products, stock, and margins.",
    },
  ]);

  const askAssistant = useAskAssistant();

  const sendMessage = async (content: string) => {
    if (!content.trim()) {
      return;
    }

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content,
    };

    setMessages((previous) => [...previous, userMessage]);
    setMessage("");

    try {
      const response = await askAssistant.mutateAsync(content);
      setMessages((previous) => [
        ...previous,
        {
          id: response.id,
          role: "assistant",
          content: response.content,
        },
      ]);
    } catch {
      const fallbackText =
        "I couldn't reach the AI endpoint. Check NEXT_PUBLIC_API_URL and backend status.";

      setMessages((previous) => [
        ...previous,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: fallbackText,
        },
      ]);

      toast.error("AI service unavailable");
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await sendMessage(message);
  };

  return (
    <Card className="h-[calc(100vh-11rem)] min-h-[520px]">
      <CardHeader>
        <CardTitle>AI Assistant</CardTitle>
        <p className="text-xs text-slate-500">Powered by OpenAI (via backend API)</p>
      </CardHeader>
      <CardContent className="flex h-[calc(100%-72px)] flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((suggestion) => (
            <Button
              key={suggestion}
              variant="outline"
              size="sm"
              onClick={() => sendMessage(suggestion)}
            >
              {suggestion}
            </Button>
          ))}
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-4">
          {messages.map((entry) => (
            <div
              key={entry.id}
              className={`flex ${entry.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                  entry.role === "user"
                    ? "bg-[#2F80ED] text-white"
                    : "bg-white text-slate-800"
                }`}
              >
                <div className="mb-1 flex items-center gap-1 text-xs opacity-80">
                  {entry.role === "user" ? (
                    <>
                      <User className="h-3 w-3" /> You
                    </>
                  ) : (
                    <>
                      <Bot className="h-3 w-3" /> Assistant
                    </>
                  )}
                </div>
                <p>{entry.content}</p>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <Input
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Ask about your business data..."
          />
          <Button type="submit" size="icon" disabled={askAssistant.isPending}>
            <SendHorizontal className="h-4 w-4" />
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
