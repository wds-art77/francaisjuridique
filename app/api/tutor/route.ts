import { NextResponse } from "next/server";
import { aiConfig, databaseLedger, providerFor } from "@/lib/ai/runtime";
import { TutorRequestSchema } from "@/lib/ai/schema";
import { runTutorTurn } from "@/lib/ai/tutor";
import { getMember } from "@/lib/auth";
import { isSameOrigin } from "@/lib/security/origin";

export const maxDuration = 60;

const STATUS: Record<string, number> = {
  FORBIDDEN_ORIGIN: 403,
  UNAUTHENTICATED: 401,
  AI_DISABLED: 503,
  INVALID_REQUEST: 400,
  DAILY_LIMIT: 429,
  MONTHLY_CAP: 429,
  AI_REFUSED: 422,
  AI_FORMAT: 502,
  AI_UNAVAILABLE: 502,
  LEDGER_ERROR: 503,
};

function fail(code: string, requestId: string) {
  return NextResponse.json(
    { code, message: code, requestId },
    { status: STATUS[code] ?? 500, headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();
  if (!isSameOrigin(request)) return fail("FORBIDDEN_ORIGIN", requestId);

  const member = await getMember();
  if (!member) return fail("UNAUTHENTICATED", requestId);

  const config = aiConfig();
  if (!config.enabled) return fail("AI_DISABLED", requestId);

  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 40_000) return fail("INVALID_REQUEST", requestId);
    body = JSON.parse(raw);
  } catch {
    return fail("INVALID_REQUEST", requestId);
  }
  const parsed = TutorRequestSchema.safeParse(body);
  if (!parsed.success) return fail("INVALID_REQUEST", requestId);

  const outcome = await runTutorTurn({
    config,
    provider: providerFor(config),
    ledger: databaseLedger(),
    userId: member.userId,
    request: parsed.data,
  });

  // Logged: request id and outcome code only. Never the message or the reply.
  console.info(JSON.stringify({ event: "tutor_turn", requestId, ok: outcome.ok, code: outcome.ok ? null : outcome.code }));

  if (!outcome.ok) return fail(outcome.code, requestId);
  return NextResponse.json(
    { reply: outcome.reply, turnsLeft: outcome.turnsLeft, requestId },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
