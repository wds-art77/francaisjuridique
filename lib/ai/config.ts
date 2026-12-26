// Pure parsing of the AI configuration, so it can be unit-tested.
// Fails closed: anything missing or malformed leaves the tutor off.

export type AiConfig =
  | { enabled: false; reason: string }
  | {
      enabled: true;
      provider: "fake" | "anthropic";
      model: string;
      /** Micro-euro per token (EUR per million tokens). */
      priceInPerMTok: number;
      priceOutPerMTok: number;
      monthlyCapMicro: number;
      dailyTurns: number;
      maxOutputTokens: number;
    };

type Env = Record<string, string | undefined>;

const positive = (value: string | undefined): number | null => {
  if (value === undefined || value.trim() === "") return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : null;
};

export function parseAiConfig(env: Env): AiConfig {
  if (env.AI_ENABLED !== "true") return { enabled: false, reason: "AI_ENABLED is not true" };
  const provider = env.AI_PROVIDER;
  if (provider !== "fake" && provider !== "anthropic") {
    return { enabled: false, reason: "AI_PROVIDER must be fake or anthropic" };
  }
  const monthlyCap = positive(env.AI_MONTHLY_CAP_EUR) ?? 100;
  const dailyTurns = positive(env.AI_DAILY_TURNS) ?? 10;
  const maxOutputTokens = positive(env.AI_MAX_OUTPUT_TOKENS) ?? 4000;

  if (provider === "fake") {
    return {
      enabled: true,
      provider,
      model: "fake-tutor",
      priceInPerMTok: 0,
      priceOutPerMTok: 0,
      monthlyCapMicro: Math.round(monthlyCap * 1e6),
      dailyTurns: Math.floor(dailyTurns),
      maxOutputTokens: Math.floor(maxOutputTokens),
    };
  }

  if (!env.ANTHROPIC_API_KEY) return { enabled: false, reason: "ANTHROPIC_API_KEY is missing" };
  if (!env.AI_TEXT_MODEL) return { enabled: false, reason: "AI_TEXT_MODEL is missing" };
  const priceIn = positive(env.AI_PRICE_INPUT_EUR_PER_MTOK);
  const priceOut = positive(env.AI_PRICE_OUTPUT_EUR_PER_MTOK);
  if (priceIn === null || priceOut === null || priceIn === 0 || priceOut === 0) {
    return { enabled: false, reason: "AI price variables are missing, so spend cannot be capped" };
  }
  return {
    enabled: true,
    provider,
    model: env.AI_TEXT_MODEL,
    priceInPerMTok: priceIn,
    priceOutPerMTok: priceOut,
    monthlyCapMicro: Math.round(monthlyCap * 1e6),
    dailyTurns: Math.floor(dailyTurns),
    maxOutputTokens: Math.floor(maxOutputTokens),
  };
}

/** Cost in micro-euro for a number of tokens at the configured prices. */
export function costMicro(config: Extract<AiConfig, { enabled: true }>, input: number, output: number): number {
  return Math.ceil(input * config.priceInPerMTok + output * config.priceOutPerMTok);
}
