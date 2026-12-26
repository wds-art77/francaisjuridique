import type { Metadata } from "next";
import { Card, Page } from "@/components/ui";
import { aiConfig } from "@/lib/ai/runtime";
import { requireMember } from "@/lib/auth";
import { createUserClient } from "@/lib/db/server";
import { serviceRoleKey } from "@/lib/env";
import { getDictionary } from "@/lib/i18n";
import { inviteMember, revokeMember } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.teacher.title };
}

type Props = { searchParams: Promise<{ etat?: string | string[] }> };
type MemberRow = { user_id: string; invited_email: string; role: "student" | "teacher" | "admin"; revoked_at: string | null };

const euro = (micro: number, locale: string) =>
  new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" }).format(micro / 1e6);

export default async function EnseignantPage({ searchParams }: Props) {
  const actor = await requireMember(["teacher", "admin"]);
  const { locale, t } = await getDictionary();
  const s = t.teacher;
  const { etat } = await searchParams;
  const supabase = (await createUserClient())!;

  // Read as the teacher: row-level security limits this to the teacher's cohort.
  const { data: members } = await supabase
    .from("memberships")
    .select("user_id, invited_email, role, revoked_at")
    .eq("cohort_id", actor.cohortId)
    .order("created_at");
  const { data: usage } = await supabase.rpc("usage_summary_month");
  const totals = (usage as { turns: number; cost_micro_eur: number }[] | null)?.[0];
  const ai = aiConfig();
  const canManage = serviceRoleKey() !== null;

  const notices: Record<string, { text: string; alert: boolean }> = {
    invite: { text: s.invited, alert: false },
    revoque: { text: s.revokedDone, alert: false },
    echec: { text: s.inviteFailed, alert: true },
  };
  const notice = typeof etat === "string" ? notices[etat] : undefined;

  return (
    <Page>
      <h1 className="text-4xl">{s.title}</h1>
      {notice ? (
        <p role={notice.alert ? "alert" : "status"} className="mt-4 border-l-4 border-gold pl-3 font-semibold">
          {notice.text}
        </p>
      ) : null}

      <section aria-labelledby="members" className="mt-8">
        <h2 id="members" className="text-2xl">
          {s.membersTitle}
        </h2>
        <div className="mt-3 overflow-x-auto rounded-md border border-rule bg-white">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-rule">
                <th scope="col" className="p-3">{s.email}</th>
                <th scope="col" className="p-3">{s.role}</th>
                <th scope="col" className="p-3">{s.status}</th>
                <th scope="col" className="p-3"><span className="sr-only">{s.revoke}</span></th>
              </tr>
            </thead>
            <tbody>
              {((members as MemberRow[] | null) ?? []).map((m) => (
                <tr key={m.user_id} className="border-b border-rule last:border-0">
                  <td className="p-3 break-all">{m.invited_email}</td>
                  <td className="p-3">{t.dash.role[m.role]}</td>
                  <td className="p-3">{m.revoked_at ? s.revoked : s.active}</td>
                  <td className="p-3">
                    {canManage && !m.revoked_at && m.user_id !== actor.userId ? (
                      <form action={revokeMember}>
                        <input type="hidden" name="userId" value={m.user_id} />
                        <button type="submit" className="min-h-11 rounded border border-navy px-3 text-sm font-semibold text-navy hover:bg-ivory">
                          {s.revoke}
                        </button>
                      </form>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="text-2xl">{s.inviteTitle}</h2>
          <p className="mt-2 text-sm text-muted">{s.inviteHelp}</p>
          {canManage ? (
            <form action={inviteMember} className="mt-4">
              <label htmlFor="invite-email" className="block font-semibold">{s.email}</label>
              <input id="invite-email" name="email" type="email" required autoComplete="off"
                className="mt-1 min-h-11 w-full rounded border border-muted bg-white px-3" />
              <label htmlFor="invite-role" className="mt-3 block font-semibold">{s.role}</label>
              <select id="invite-role" name="role" defaultValue="student"
                className="mt-1 min-h-11 w-full rounded border border-muted bg-white px-2">
                <option value="student">{t.dash.role.student}</option>
                <option value="teacher">{t.dash.role.teacher}</option>
              </select>
              <button type="submit" className="mt-4 min-h-11 rounded bg-navy px-5 font-semibold text-ivory hover:bg-ink">
                {s.inviteSubmit}
              </button>
            </form>
          ) : (
            <p className="mt-3">{s.unavailable}</p>
          )}
        </Card>
        <Card>
          <h2 className="text-2xl">{s.usageTitle}</h2>
          <dl className="mt-3 space-y-2">
            <div className="flex justify-between gap-4">
              <dt>{s.aiState}</dt>
              <dd className="font-semibold">{ai.enabled ? s.aiOn : s.aiOff}</dd>
            </div>
            {ai.enabled ? (
              <div className="flex justify-between gap-4">
                <dt>{s.model}</dt>
                <dd className="font-semibold break-all">{ai.model}</dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-4">
              <dt>{s.turns}</dt>
              <dd className="font-semibold">{totals ? Number(totals.turns) : 0}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt>{s.spend}</dt>
              <dd className="font-semibold">{euro(totals ? Number(totals.cost_micro_eur) : 0, locale)}</dd>
            </div>
            {ai.enabled ? (
              <div className="flex justify-between gap-4">
                <dt>{s.cap}</dt>
                <dd className="font-semibold">{euro(ai.monthlyCapMicro, locale)}</dd>
              </div>
            ) : null}
          </dl>
          <p className="mt-3 text-sm text-muted">{s.usageNote}</p>
        </Card>
      </div>
    </Page>
  );
}
