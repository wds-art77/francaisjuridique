import type { AiProvider } from "@/lib/ai/provider";

/** Deterministic stand-in for local development and CI. Calls nothing. */
export const fakeProvider: AiProvider = {
  async chatStructured(input) {
    const last = input.turns.at(-1)?.text ?? "";
    return {
      ok: true,
      reply: {
        replyFr: `[Réponse simulée] Vous avez écrit : « ${last.slice(0, 120)} ». Le tuteur réel n'est pas activé.`,
        explanationNl: input.system.includes("Dutch help is requested")
          ? "[Gesimuleerd antwoord] De echte tutor is niet ingeschakeld."
          : null,
        hints: [],
        languageSuggestions: [],
        citations: [],
        evidenceStatus: "general_language",
        notice: null,
      },
      inputTokens: Math.ceil((input.system.length + last.length) / 3),
      outputTokens: 60,
    };
  },
};
