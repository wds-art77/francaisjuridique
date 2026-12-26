import { describe, expect, it } from "vitest";
import { costMicro, parseAiConfig } from "@/lib/ai/config";
import type { AiProvider, ChatStructuredResult } from "@/lib/ai/provider";
import { fakeProvider } from "@/lib/ai/providers/fake";
import { buildTutorSystemPrompt } from "@/lib/ai/prompts/tutor.v1";
import { sanitizeReply, TutorRequestSchema, type TutorReply } from "@/lib/ai/schema";
import { runTutorTurn, type UsageLedger } from "@/lib/ai/tutor";

const real = {
  AI_ENABLED: "true",
  AI_PROVIDER: "anthropic",
  AI_TEXT_MODEL: "some-model",
  ANTHROPIC_API_KEY: "placeholder",
  AI_PRICE_INPUT_EUR_PER_MTOK: "4",
  AI_PRICE_OUTPUT_EUR_PER_MTOK: "20",
};

describe("AI configuration fails closed", () => {
  it("is off by default and when the flag is anything but true", () => {
    expect(parseAiConfig({}).enabled).toBe(false);
    expect(parseAiConfig({ ...real, AI_ENABLED: "1" }).enabled).toBe(false);
  });
  it.each(["AI_PROVIDER", "AI_TEXT_MODEL", "ANTHROPIC_API_KEY", "AI_PRICE_INPUT_EUR_PER_MTOK", "AI_PRICE_OUTPUT_EUR_PER_MTOK"])(
    "is off when %s is missing",
    (key) => {
      expect(parseAiConfig({ ...real, [key]: undefined }).enabled).toBe(false);
    },
  );
  it("rejects an unknown provider instead of falling back", () => {
    expect(parseAiConfig({ ...real, AI_PROVIDER: "other" }).enabled).toBe(false);
  });
  it("applies the default cap of 100 euro and 10 turns a day", () => {
    const config = parseAiConfig(real);
    expect(config).toMatchObject({ enabled: true, monthlyCapMicro: 100_000_000, dailyTurns: 10 });
  });
  it("computes cost in micro-euro", () => {
    const config = parseAiConfig(real);
    if (!config.enabled) throw new Error("expected enabled");
    expect(costMicro(config, 2500, 500)).toBe(2500 * 4 + 500 * 20); // 0.02 euro
  });
});

const reply = (over: Partial<TutorReply> = {}): TutorReply => ({
  replyFr: "Bonjour",
  explanationNl: null,
  hints: [],
  languageSuggestions: [],
  citations: [],
  evidenceStatus: "general_language",
  notice: null,
  ...over,
});

describe("reply validation", () => {
  const cite = { sourceId: "s", versionId: "v", chunkId: "c1", pageLabel: "12" };
  it("drops citations that were not retrieved and downgrades a grounded claim", () => {
    const out = sanitizeReply(reply({ citations: [cite], evidenceStatus: "grounded" }), new Set());
    expect(out.citations).toEqual([]);
    expect(out.evidenceStatus).toBe("insufficient");
    expect(out.notice).toBe("citation_removed");
  });
  it("keeps a citation that was retrieved", () => {
    const out = sanitizeReply(reply({ citations: [cite], evidenceStatus: "grounded" }), new Set(["c1"]));
    expect(out.citations).toHaveLength(1);
    expect(out.evidenceStatus).toBe("grounded");
  });
  it("limits hints to three and clips long text", () => {
    const out = sanitizeReply(reply({ hints: ["a", "b", "c", "d"], replyFr: "x".repeat(9000) }), new Set());
    expect(out.hints).toHaveLength(3);
    expect(out.replyFr).toHaveLength(4000);
  });
});

describe("request validation", () => {
  it("rejects oversized messages, unknown modes and long histories", () => {
    const base = { mode: "hint", message: "Bonjour" };
    expect(TutorRequestSchema.safeParse(base).success).toBe(true);
    expect(TutorRequestSchema.safeParse({ ...base, message: "x".repeat(1501) }).success).toBe(false);
    expect(TutorRequestSchema.safeParse({ ...base, mode: "grade" }).success).toBe(false);
    const history = Array.from({ length: 9 }, () => ({ role: "user", text: "a" }));
    expect(TutorRequestSchema.safeParse({ ...base, history }).success).toBe(false);
  });
});

describe("system prompt", () => {
  it("forbids citations while no sources exist and never mentions the student", () => {
    const prompt = buildTutorSystemPrompt("explain_term", false);
    expect(prompt).toContain('"citations" must be an empty list');
    expect(prompt).toContain("Do not grade");
  });
});

function harness(results: ChatStructuredResult[], reserve: Awaited<ReturnType<UsageLedger["reserve"]>> = { outcome: "ok", eventId: "e1", turnsUsed: 3 }) {
  const calls = { provider: 0, settled: [] as Parameters<UsageLedger["settle"]>[0][] };
  const provider: AiProvider = {
    async chatStructured() {
      return results[calls.provider++]!;
    },
  };
  const ledger: UsageLedger = {
    async reserve() {
      return reserve;
    },
    async settle(args) {
      calls.settled.push(args);
    },
  };
  const config = parseAiConfig(real);
  if (!config.enabled) throw new Error("expected enabled");
  const request = TutorRequestSchema.parse({ mode: "explain_term", message: "Que veut dire arrêt ?" });
  return { calls, run: () => runTutorTurn({ config, provider, ledger, userId: "u1", request }) };
}

describe("tutor turn", () => {
  it("does not call the model when the daily limit or the monthly cap is reached", async () => {
    for (const outcome of ["daily_limit", "monthly_cap"] as const) {
      const h = harness([], { outcome });
      const result = await h.run();
      expect(result).toEqual({ ok: false, code: outcome === "daily_limit" ? "DAILY_LIMIT" : "MONTHLY_CAP" });
      expect(h.calls.provider).toBe(0);
    }
  });
  it("settles actual usage and reports the turns left", async () => {
    const h = harness([{ ok: true, reply: reply(), inputTokens: 1000, outputTokens: 200 }]);
    const result = await h.run();
    expect(result).toMatchObject({ ok: true, turnsLeft: 7 });
    expect(h.calls.settled).toEqual([
      { eventId: "e1", status: "settled", inputTokens: 1000, outputTokens: 200, costMicro: 1000 * 4 + 200 * 20 },
    ]);
  });
  it("retries a format failure once and bills both attempts", async () => {
    const h = harness([
      { ok: false, kind: "format", inputTokens: 900, outputTokens: 50 },
      { ok: true, reply: reply(), inputTokens: 900, outputTokens: 100 },
    ]);
    expect((await h.run()).ok).toBe(true);
    expect(h.calls.provider).toBe(2);
    expect(h.calls.settled[0]).toMatchObject({ inputTokens: 1800, outputTokens: 150 });
  });
  it("gives up after the second format failure and records the cost as failed", async () => {
    const bad: ChatStructuredResult = { ok: false, kind: "format", inputTokens: 10, outputTokens: 10 };
    const h = harness([bad, bad, bad]);
    expect(await h.run()).toEqual({ ok: false, code: "AI_FORMAT" });
    expect(h.calls.provider).toBe(2);
    expect(h.calls.settled[0]).toMatchObject({ status: "failed", costMicro: 20 * 4 + 20 * 20 });
  });
  it("does not retry a refusal or a provider outage", async () => {
    for (const [kind, code] of [["refused", "AI_REFUSED"], ["provider", "AI_UNAVAILABLE"]] as const) {
      const h = harness([{ ok: false, kind, inputTokens: 0, outputTokens: 0 }]);
      expect(await h.run()).toEqual({ ok: false, code });
      expect(h.calls.provider).toBe(1);
    }
  });
  it("removes invented citations from a model reply", async () => {
    const invented = reply({
      evidenceStatus: "grounded",
      citations: [{ sourceId: "x", versionId: "1", chunkId: "made-up", pageLabel: "3" }],
    });
    const h = harness([{ ok: true, reply: invented, inputTokens: 1, outputTokens: 1 }]);
    const result = await h.run();
    expect(result.ok && result.reply.citations).toEqual([]);
    expect(result.ok && result.reply.evidenceStatus).toBe("insufficient");
  });
});

describe("fake provider", () => {
  it("answers without any network call and marks itself as simulated", async () => {
    const result = await fakeProvider.chatStructured({ system: "", turns: [{ role: "user", text: "Bonjour" }], model: "fake", maxOutputTokens: 10 });
    expect(result.ok && result.reply.replyFr).toContain("simulée");
  });
});
