import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { AiProvider } from "@/lib/ai/provider";
import { TutorReplySchema } from "@/lib/ai/schema";

let client: Anthropic | null = null;
const getClient = () => (client ??= new Anthropic({ timeout: 45_000, maxRetries: 1 }));

export const anthropicProvider: AiProvider = {
  async chatStructured(input) {
    try {
      const response = await getClient().messages.parse({
        model: input.model,
        max_tokens: input.maxOutputTokens,
        system: input.system,
        messages: input.turns.map((turn) => ({ role: turn.role, content: turn.text })),
        output_config: { effort: "low", format: zodOutputFormat(TutorReplySchema) },
      });
      const usage = {
        inputTokens:
          response.usage.input_tokens +
          (response.usage.cache_creation_input_tokens ?? 0) +
          (response.usage.cache_read_input_tokens ?? 0),
        outputTokens: response.usage.output_tokens,
      };
      if (response.stop_reason === "refusal") return { ok: false, kind: "refused", ...usage };
      if (response.stop_reason !== "end_turn" || !response.parsed_output) {
        return { ok: false, kind: "format", ...usage };
      }
      return { ok: true, reply: response.parsed_output, ...usage };
    } catch (error) {
      if (error instanceof Anthropic.APIError) {
        return { ok: false, kind: "provider", inputTokens: 0, outputTokens: 0 };
      }
      // parse() throws on cut-off or invalid JSON: a format failure, billed but unknown usage.
      return { ok: false, kind: "format", inputTokens: 0, outputTokens: 0 };
    }
  },
};
