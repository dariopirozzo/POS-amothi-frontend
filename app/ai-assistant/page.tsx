import { ChatInterface } from "@/components/ai/chat-interface";
import { AppShell } from "@/components/layout/app-shell";

export default function AiAssistantPage() {
  return (
    <AppShell title="AI Assistant" subtitle="Ask your business anything">
      <ChatInterface />
    </AppShell>
  );
}
