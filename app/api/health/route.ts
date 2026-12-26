import { NextResponse } from "next/server";
import { aiConfig } from "@/lib/ai/runtime";
import { supabaseConfig } from "@/lib/env";

export const dynamic = "force-dynamic";

// Reports which features are configured. No secrets, no reasons, no versions.
export function GET() {
  return NextResponse.json(
    { ok: true, accounts: supabaseConfig() !== null, tutor: aiConfig().enabled },
    { headers: { "Cache-Control": "no-store" } },
  );
}
