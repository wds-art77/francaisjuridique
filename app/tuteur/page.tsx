import type { Metadata } from "next";
import { Card, Page } from "@/components/ui";
import { aiConfig } from "@/lib/ai/runtime";
import { requireMember } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n";
import { TutorChat } from "./chat";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.tutor.title };
}

export default async function TuteurPage() {
  await requireMember();
  const { t } = await getDictionary();
  const enabled = aiConfig().enabled;
  return (
    <Page>
      <h1 className="text-4xl">{t.tutor.title}</h1>
      <p className="mt-3 max-w-2xl text-muted">{t.tutor.intro}</p>
      <Card className="mt-6 max-w-3xl">
        <p className="border-l-4 border-gold pl-3">{t.tutor.aiNotice}</p>
        <p className="mt-2 border-l-4 border-gold pl-3">{t.tutor.privacy}</p>
      </Card>
      {enabled ? (
        <TutorChat labels={t.tutor} />
      ) : (
        <Card className="mt-6 max-w-3xl">
          <p role="status">{t.tutor.disabled}</p>
        </Card>
      )}
    </Page>
  );
}
