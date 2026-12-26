import { costMicro, type AiConfig } from "@/lib/ai/config";
import { buildTutorSystemPrompt } from "@/lib/ai/prompts/tutor.v1";
import type { AiProvider, ChatTurn } from "@/lib/ai/provider";
import { sanitizeReply, type TutorReply, type TutorRequest } from "@/lib/ai/schema";

type Enabled = Extract<AiConfig, { enabled: true }>;

/** Budget ledger. Implemented by the database in production, by a stub in tests. */
export interface UsageLedger {
  reserve(args: { userId: string; model: string; estimateMicro: number; dailyTurns: number; monthlyCapMicro: number }): Promise<
    { outcome: "ok"; eventId: string; turnsUsed: number } | { outcome: "daily_limit" | "monthly_cap" | "error" }
  >;
  settle(args: { eventId: string; status: "settled" | "failed"; inputTokens: number; outputTokens: number; costMicro: number }): Promise<void>;
}

export type TutorOutcome =
  | { ok: true; reply: TutorReply; turnsLeft: number }
  | { ok: false; code: "DAILY_LIMIT" | "MONTHLY_CAP" | "AI_REFUSED" | "AI_FORMAT" | "AI_UNAVAILABLE" | "LEDGER_ERROR" };

const estimateTokens = (text: string) => Math.ceil(text.length / 3);

/**
 * One tutor turn: reserve budget, call the model, validate, settle.
 * A format failure is retried once, and both attempts are paid for.
 * No source retrieval exists yet, so the set of citable chunks is empty.
 */
export async function runTutorTurn(deps: {
  config: Enabled;
  provider: AiProvider;
  ledger: UsageLedger;
  userId: string;
  request: TutorRequest;
}): Promise<TutorOutcome> {
  const { config, provider, ledger, userId, request } = deps;
  const system = buildTutorSystemPrompt(request.mode, request.dutchHelp);
  const turns: ChatTurn[] = [...request.history, { role: "user", text: request.message }];
  const inputEstimate = estimateTokens(system) + turns.reduce((n, t) => n + estimateTokens(t.text), 0);
  // Worst case for one attempt and its single retry.
  const estimateMicro = 2 * costMicro(config, inputEstimate, config.maxOutputTokens);

  const reservation = await ledger.reserve({
    userId,
    model: config.model,
    estimateMicro,
    dailyTurns: config.dailyTurns,
    monthlyCapMicro: config.monthlyCapMicro,
  });
  if (reservation.outcome === "daily_limit") return { ok: false, code: "DAILY_LIMIT" };
  if (reservation.outcome === "monthly_cap") return { ok: false, code: "MONTHLY_CAP" };
  if (reservation.outcome !== "ok") return { ok: false, code: "LEDGER_ERROR" };

  let inputTokens = 0;
  let outputTokens = 0;
  let failure: "AI_REFUSED" | "AI_FORMAT" | "AI_UNAVAILABLE" = "AI_UNAVAILABLE";

  for (let attempt = 0; attempt < 2; attempt++) {
    const result = await provider.chatStructured({
      system,
      turns,
      model: config.model,
      maxOutputTokens: config.maxOutputTokens,
    });
    inputTokens += result.inputTokens;
    outputTokens += result.outputTokens;
    if (result.ok) {
      await ledger.settle({
        eventId: reservation.eventId,
        status: "settled",
        inputTokens,
        outputTokens,
        costMicro: costMicro(config, inputTokens, outputTokens),
      });
      return {
        ok: true,
        reply: sanitizeReply(result.reply, new Set()),
        turnsLeft: Math.max(0, config.dailyTurns - reservation.turnsUsed),
      };
    }
    failure = result.kind === "refused" ? "AI_REFUSED" : result.kind === "format" ? "AI_FORMAT" : "AI_UNAVAILABLE";
    if (result.kind !== "format") break;
  }

  await ledger.settle({
    eventId: reservation.eventId,
    status: "failed",
    inputTokens,
    outputTokens,
    costMicro: costMicro(config, inputTokens, outputTokens),
  });
  return { ok: false, code: failure };
}
