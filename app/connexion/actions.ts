"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createUserClient } from "@/lib/db/server";
import { appBaseUrl } from "@/lib/env";

export async function requestLoginLink(formData: FormData): Promise<void> {
  const email = z.email().max(254).safeParse(String(formData.get("email") ?? "").trim().toLowerCase());
  if (!email.success) redirect("/connexion?etat=invalide");
  const supabase = await createUserClient();
  if (!supabase) redirect("/connexion?etat=indisponible");
  // shouldCreateUser: false means only invited addresses receive a link.
  // The answer is the same either way, so addresses cannot be probed.
  await supabase.auth.signInWithOtp({
    email: email.data,
    options: { shouldCreateUser: false, emailRedirectTo: `${appBaseUrl()}/auth/confirm` },
  });
  redirect("/connexion?etat=envoye");
}
