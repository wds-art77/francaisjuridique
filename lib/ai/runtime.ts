import "server-only";
import { parseAiConfig, type AiConfig } from "@/lib/ai/config";
import type { AiProvider } from "@/lib/ai/provider";
import { anthropicProvider } from "@/lib/ai/providers/anthropic";
import { fakeProvider } from "@/lib/ai/providers/fake";
import type { UsageLedger } from "@/lib/ai/tutor";
import { createServiceClient } from "@/lib/db/server";

export function aiConfig(): AiConfig {
  const config = parseAiConfig(process.env);
  if (config.enabled && !createServiceClient()) {
    return { enabled: false, reason: "database service key is missing, so usage cannot be recorded" };
  }
  return config;
}

export function providerFor(config: Extract<AiConfig, { enabled: true }>): AiProvider {
  // No fallback: the configured provider is the only one ever called.
  return config.provider === "anthropic" ? anthropicProvider : fakeProvider;
}

export function databaseLedger(): UsageLedger {
  return {
    async reserve(args) {
      const db = createServiceClient();
      if (!db) return { outcome: "error" };
      const { data, error } = await db.rpc("reserve_tutor_turn", {
        p_user: args.userId,
        p_model: args.model,
        p_estimate_micro: args.estimateMicro,
        p_daily_turns: args.dailyTurns,
        p_monthly_cap_micro: args.monthlyCapMicro,
      });
      const row = (data as { event_id: string | null; outcome: string; turns_used: number }[] | null)?.[0];
      if (error || !row) return { outcome: "error" };
      if (row.outcome === "ok" && row.event_id) {
        return { outcome: "ok", eventId: row.event_id, turnsUsed: row.turns_used };
      }
      return { outcome: row.outcome === "daily_limit" ? "daily_limit" : row.outcome === "monthly_cap" ? "monthly_cap" : "error" };
    },
    async settle(args) {
      const db = createServiceClient();
      if (!db) return;
      await db.rpc("settle_tutor_turn", {
        p_event: args.eventId,
        p_status: args.status,
        p_input_tokens: args.inputTokens,
        p_output_tokens: args.outputTokens,
        p_cost_micro: args.costMicro,
      });
    },
  };
}
