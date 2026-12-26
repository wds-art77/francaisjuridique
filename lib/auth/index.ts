import "server-only";
import { redirect } from "next/navigation";
import { createUserClient } from "@/lib/db/server";

export type Role = "student" | "teacher" | "admin";
export type Member = { userId: string; email: string; cohortId: string; role: Role };

/**
 * Verifies the session with the auth server and reads the membership from the
 * database on every call. Role never comes from the token or the browser.
 */
export async function getMember(): Promise<Member | null> {
  const supabase = await createUserClient();
  if (!supabase) return null;
  const { data: auth, error } = await supabase.auth.getUser();
  if (error || !auth.user) return null;
  const { data: rows } = await supabase
    .from("memberships")
    .select("cohort_id, role, revoked_at")
    .eq("user_id", auth.user.id)
    .is("revoked_at", null)
    .limit(1);
  const row = rows?.[0];
  if (!row) return null;
  return {
    userId: auth.user.id,
    email: auth.user.email ?? "",
    cohortId: row.cohort_id as string,
    role: row.role as Role,
  };
}

export async function requireMember(roles?: Role[]): Promise<Member> {
  const member = await getMember();
  if (!member) redirect("/connexion");
  if (roles && !roles.includes(member.role)) redirect("/dashboard");
  return member;
}

export function isStaff(member: Member): boolean {
  return member.role === "teacher" || member.role === "admin";
}
