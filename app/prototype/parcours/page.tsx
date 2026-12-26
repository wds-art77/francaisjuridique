import type { Metadata } from "next";
import Link from "next/link";
import { Card, Empty, Page } from "@/components/ui";
import { getDictionary } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.parcours.title };
}

export default async function ParcoursPage() {
  const { t } = await getDictionary();
  const p = t.parcours;
  return (
    <Page>
      <h1 className="text-4xl">{p.title}</h1>
      <p className="mt-3 max-w-2xl text-muted">{p.intro}</p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="text-2xl">{p.resumeTitle}</h2>
          <Empty>{p.resumeEmpty}</Empty>
          <p className="mt-3">
            <Link href="/prototype/exercice">{p.resumeAction}</Link>
          </p>
        </Card>
        <Card>
          <h2 className="text-2xl">{p.practiceTitle}</h2>
          <ul className="mt-2 space-y-2">
            <li>
              <Link href="/prototype/lexique">{p.practiceLexique}</Link>
            </li>
            <li>
              <Link href="/prototype/exercice">{p.practiceExercise}</Link>
            </li>
          </ul>
        </Card>
        <Card>
          <h2 className="text-2xl">{p.reviewTitle}</h2>
          <Empty>{p.reviewEmpty}</Empty>
        </Card>
        <Card>
          <h2 className="text-2xl">{p.historyTitle}</h2>
          <Empty>{p.historyEmpty}</Empty>
        </Card>
        <Card className="md:col-span-2">
          <h2 className="text-2xl">{p.aiTitle}</h2>
          <p>{p.aiOff}</p>
        </Card>
      </div>
    </Page>
  );
}
