import { NextResponse } from "next/server";
import { createUserClient } from "@/lib/db/server";
import { appBaseUrl } from "@/lib/env";
import { isSameOrigin } from "@/lib/security/origin";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new NextResponse(null, { status: 403 });
  const supabase = await createUserClient();
  await supabase?.auth.signOut();
  return NextResponse.redirect(`${appBaseUrl()}/`, 303);
}
