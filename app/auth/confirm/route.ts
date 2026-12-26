import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createUserClient } from "@/lib/db/server";
import { appBaseUrl } from "@/lib/env";

const OTP_TYPES: EmailOtpType[] = ["email", "magiclink", "invite", "signup"];

// Landing point of the e-mailed link. Accepts both link styles Supabase can
// send: ?token_hash=&type= (custom template) and ?code= (default template).
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const to = (path: string) => NextResponse.redirect(`${appBaseUrl()}${path}`, 303);
  const supabase = await createUserClient();
  if (!supabase) return to("/connexion?etat=indisponible");

  const tokenHash = params.get("token_hash");
  const type = params.get("type") as EmailOtpType | null;
  const code = params.get("code");
  let ok = false;
  if (tokenHash && type && OTP_TYPES.includes(type)) {
    ok = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;
  } else if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  }
  if (!ok) return to("/connexion?etat=erreur");

  const { data } = await supabase.auth.getUser();
  if (!data.user) return to("/connexion?etat=erreur");
  const { data: rows } = await supabase
    .from("memberships")
    .select("user_id")
    .eq("user_id", data.user.id)
    .is("revoked_at", null)
    .limit(1);
  if (!rows?.length) {
    await supabase.auth.signOut();
    return to("/connexion?etat=refuse");
  }
  // First sign-in: create the profile row. A duplicate is harmless.
  await supabase.from("profiles").insert({ user_id: data.user.id });
  return to("/dashboard");
}
