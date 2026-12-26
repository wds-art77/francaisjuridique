"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireMember } from "@/lib/auth";
import { createServiceClient } from "@/lib/db/server";

// Both actions first verify, from the database, that the caller is staff.
// Only then is the service-role client used, for this cohort only.

export async function inviteMember(formData: FormData): Promise<void> {
  const actor = await requireMember(["teacher", "admin"]);
  const email = z.email().max(254).safeParse(String(formData.get("email") ?? "").trim().toLowerCase());
  const role = z.enum(["student", "teacher"]).safeParse(formData.get("role"));
  const service = createServiceClient();
  if (!email.success || !role.success || !service) redirect("/enseignant?etat=echec");

  let userId: string | null = null;
  const created = await service.auth.admin.createUser({ email: email.data, email_confirm: true });
  if (created.data.user) {
    userId = created.data.user.id;
  } else {
    // Address already has an account: look it up.
    for (let page = 1; page <= 10 && !userId; page++) {
      const { data } = await service.auth.admin.listUsers({ page, perPage: 200 });
      userId = data?.users.find((u) => u.email?.toLowerCase() === email.data)?.id ?? null;
      if (!data || data.users.length < 200) break;
    }
  }
  if (!userId) redirect("/enseignant?etat=echec");

  const { error } = await service.from("memberships").upsert({
    user_id: userId,
    cohort_id: actor.cohortId,
    role: role.data,
    invited_email: email.data,
    revoked_at: null,
  });
  if (error) redirect("/enseignant?etat=echec");
  await service.from("audit_events").insert({ actor_id: actor.userId, action: "member.invite", target: userId });
  redirect("/enseignant?etat=invite");
}

export async function revokeMember(formData: FormData): Promise<void> {
  const actor = await requireMember(["teacher", "admin"]);
  const target = z.uuid().safeParse(formData.get("userId"));
  const service = createServiceClient();
  if (!target.success || !service || target.data === actor.userId) redirect("/enseignant?etat=echec");

  await service
    .from("memberships")
    .update({ revoked_at: new Date().toISOString() })
    .eq("user_id", target.data)
    .eq("cohort_id", actor.cohortId);
  await service.from("audit_events").insert({ actor_id: actor.userId, action: "member.revoke", target: target.data });
  redirect("/enseignant?etat=revoque");
}
