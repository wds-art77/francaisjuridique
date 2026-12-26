import type { Metadata } from "next";
import { Card, DemoTag, Page } from "@/components/ui";
import { demoGlossary } from "@/content/demo/glossary";
import { getDictionary } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.lexique.title };
}

export default async function LexiquePage() {
  const { locale, t } = await getDictionary();
  const l = t.lexique;
  return (
    <Page>
      <h1 className="text-4xl">{l.title}</h1>
      <p className="mt-3 max-w-2xl text-muted">{l.intro}</p>
      <ul className="mt-8 grid gap-4 md:grid-cols-2">
        {demoGlossary.map((term) => {
          const note = locale === "nl-BE" ? term.noteNl : term.noteFr;
          return (
            <li key={term.id}>
              <Card className="h-full">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-2xl" lang="fr-BE">
                    {term.fr}
                  </h2>
                  <DemoTag>Demo</DemoTag>
                </div>
                <p className="text-sm text-muted">
                  {l.gender[term.gender]} · {l.jurisdiction}: {l.belgium}
                </p>
                <dl className="mt-4 space-y-3">
                  <div>
                    <dt className="text-sm font-semibold">{l.equivalent}</dt>
                    <dd lang="nl-BE">{term.nl}</dd>
                  </div>
                  <div>
                    <dt className="text-sm font-semibold">{l.context}</dt>
                    <dd lang="fr-BE" className="font-serif text-lg">
                      {term.contextFr}
                    </dd>
                  </div>
                  {note ? (
                    <div className="border-l-4 border-gold pl-3">
                      <dt className="text-sm font-semibold">{l.note}</dt>
                      <dd>{note}</dd>
                    </div>
                  ) : null}
                </dl>
              </Card>
            </li>
          );
        })}
      </ul>
    </Page>
  );
}
