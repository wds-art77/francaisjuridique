import type { Metadata } from "next";
import Link from "next/link";
import { Card, Page } from "@/components/ui";
import { aiConfig } from "@/lib/ai/runtime";
import { isStaff, requireMember } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.dash.title };
}

export default async function DashboardPage() {
  const member = await requireMember();
  const { t } = await getDictionary();
  const d = t.dash;
  const ai = aiConfig().enabled;
  return (
    <Page>
      <h1 className="text-4xl">{d.title}</h1>
      <p className="mt-3 text-muted">
        {d.signedInAs} {member.email} ({d.role[member.role]})
      </p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="text-2xl">{d.practiceTitle}</h2>
          <ul className="mt-2 space-y-1">
            <li>
              <Link href="/prototype/lexique" className="inline-block py-1">
                {d.lexique}
              </Link>
            </li>
            <li>
              <Link href="/prototype/exercice" className="inline-block py-1">
                {d.exercise}
              </Link>
            </li>
          </ul>
          <p className="mt-3 text-sm text-muted">{d.demoNote}</p>
        </Card>
        <Card>
          <h2 className="text-2xl">{d.tutorTitle}</h2>
          <p className="mt-2">{ai ? d.tutorOn : d.tutorOff}</p>
          {ai ? (
            <p className="mt-3">
              <Link href="/tuteur" className="inline-block py-1">
                {d.tutorOpen}
              </Link>
            </p>
          ) : null}
        </Card>
        {isStaff(member) ? (
          <Card className="md:col-span-2">
            <h2 className="text-2xl">{d.teacherTitle}</h2>
            <p className="mt-3">
              <Link href="/enseignant" className="inline-block py-1">
                {d.teacherOpen}
              </Link>
            </p>
          </Card>
        ) : null}
      </div>
    </Page>
  );
}
