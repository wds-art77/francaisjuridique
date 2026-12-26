import type { TutorReply } from "@/lib/ai/schema";

export type ChatTurn = { role: "user" | "assistant"; text: string };

export type ChatStructuredInput = {
  system: string;
  turns: ChatTurn[];
  model: string;
  maxOutputTokens: number;
};

export type ChatStructuredResult =
  | { ok: true; reply: TutorReply; inputTokens: number; outputTokens: number }
  | { ok: false; kind: "format" | "refused" | "provider"; inputTokens: number; outputTokens: number };

export interface AiProvider {
  chatStructured(input: ChatStructuredInput): Promise<ChatStructuredResult>;
}
