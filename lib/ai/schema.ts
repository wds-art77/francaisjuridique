import { z } from "zod";

export const TUTOR_MODES = ["explain_term", "hint", "compare", "conversation", "alternatives"] as const;
export type TutorMode = (typeof TUTOR_MODES)[number];

/** What the browser may send. Bounded on every field. */
export const TutorRequestSchema = z.object({
  mode: z.enum(TUTOR_MODES),
  message: z.string().trim().min(1).max(1500),
  dutchHelp: z.boolean().default(false),
  history: z
    .array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(2000) }))
    .max(8)
    .default([]),
});
export type TutorRequest = z.infer<typeof TutorRequestSchema>;

/** The structured reply the model must return. Nullable instead of optional. */
export const TutorReplySchema = z.object({
  replyFr: z.string(),
  explanationNl: z.string().nullable(),
  hints: z.array(z.string()),
  languageSuggestions: z.array(
    z.object({
      original: z.string(),
      alternative: z.string(),
      explanationNl: z.string(),
      category: z.enum(["terminology", "grammar", "register", "structure", "jurisdiction"]),
    }),
  ),
  citations: z.array(
    z.object({ sourceId: z.string(), versionId: z.string(), chunkId: z.string(), pageLabel: z.string() }),
  ),
  evidenceStatus: z.enum(["grounded", "general_language", "insufficient"]),
  notice: z.string().nullable(),
});
export type TutorReply = z.infer<typeof TutorReplySchema>;

const clip = (text: string, max: number) => (text.length > max ? text.slice(0, max) : text);

/**
 * Server-side checks after the model answers. Citations are kept only when
 * they point at a chunk that was actually retrieved for this request. A reply
 * that claims to be grounded without a valid citation is downgraded.
 */
export function sanitizeReply(reply: TutorReply, retrievedChunkIds: ReadonlySet<string>): TutorReply {
  const citations = reply.citations.filter((c) => retrievedChunkIds.has(c.chunkId));
  const dropped = citations.length !== reply.citations.length;
  const evidenceStatus =
    reply.evidenceStatus === "grounded" && citations.length === 0 ? "insufficient" : reply.evidenceStatus;
  return {
    replyFr: clip(reply.replyFr, 4000),
    explanationNl: reply.explanationNl ? clip(reply.explanationNl, 2000) : null,
    hints: reply.hints.slice(0, 3).map((h) => clip(h, 400)),
    languageSuggestions: reply.languageSuggestions.slice(0, 6).map((s) => ({
      ...s,
      original: clip(s.original, 300),
      alternative: clip(s.alternative, 300),
      explanationNl: clip(s.explanationNl, 600),
    })),
    citations,
    evidenceStatus,
    notice: dropped || evidenceStatus !== reply.evidenceStatus ? "citation_removed" : reply.notice ? clip(reply.notice, 400) : null,
  };
}
