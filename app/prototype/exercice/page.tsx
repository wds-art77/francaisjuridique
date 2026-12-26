import type { Metadata } from "next";
import Link from "next/link";
import { Card, DemoTag, Page } from "@/components/ui";
import { checkDemoAnswer, demoExercise, isOptionId } from "@/lib/exercises/demo";
import { getDictionary } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.exercice.title };
}

type Props = { searchParams: Promise<{ choix?: string | string[]; essai?: string | string[] }> };

export default async function ExercicePage({ searchParams }: Props) {
  const { t } = await getDictionary();
  const e = t.exercice;
  const params = await searchParams;
  const attempted = params.essai === "1";
  const choice = isOptionId(params.choix) ? params.choix : null;
  const result = choice ? checkDemoAnswer(choice) : null;
  const label = (id: string) => demoExercise.options.find((option) => option.id === id)?.fr ?? "";

  return (
    <Page>
      <div className="flex flex-wrap items-center gap-2">
        <DemoTag>Demo</DemoTag>
        <DemoTag>{e.notGraded}</DemoTag>
      </div>
      <h1 className="mt-3 text-4xl">{e.title}</h1>
      <p className="mt-1 text-muted">{e.kind}</p>
      <p className="mt-4 max-w-2xl">
        <strong>{e.objectiveLabel}:</strong> {e.objective}
      </p>

      <Card className="mt-6 max-w-2xl">
        {result && choice ? (
          <div>
            <p role="status" className="text-xl font-semibold text-navy">
              <span aria-hidden="true">{result.correct ? "✓ " : "✗ "}</span>
              {result.correct ? e.correct : e.incorrect}
            </p>
            <p className="mt-4 font-serif text-xl" lang="fr-BE">
              {demoExercise.promptFr}
            </p>
            <dl className="mt-4 space-y-3">
              <div>
                <dt className="text-sm font-semibold">{e.yourAnswer}</dt>
                <dd lang="fr-BE">{label(choice)}</dd>
              </div>
              {result.correct ? null : (
                <div>
                  <dt className="text-sm font-semibold">{e.correctAnswer}</dt>
                  <dd lang="fr-BE">{label(result.correctId)}</dd>
                </div>
              )}
              <div className="border-l-4 border-gold pl-3">
                <dt className="text-sm font-semibold">{e.rationaleLabel}</dt>
                <dd>{e.rationale}</dd>
              </div>
            </dl>
            <p className="mt-6">
              <Link
                href="/prototype/exercice"
                className="inline-flex min-h-11 items-center rounded bg-navy px-5 font-semibold text-ivory no-underline hover:bg-ink"
              >
                {e.retry}
              </Link>
            </p>
          </div>
        ) : (
          <form method="get" action="/prototype/exercice">
            <input type="hidden" name="essai" value="1" />
            <fieldset>
              <legend className="font-serif text-xl text-navy" lang="fr-BE">
                {demoExercise.promptFr}
              </legend>
              <p className="mt-2 text-sm text-muted">{e.instructions}</p>
              {attempted ? (
                <p role="alert" className="mt-3 font-semibold">
                  <span aria-hidden="true">! </span>
                  {e.chooseFirst}
                </p>
              ) : null}
              <ul className="mt-4 space-y-2">
                {demoExercise.options.map((option) => (
                  <li key={option.id}>
                    <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded border border-rule px-3 py-2 hover:border-navy">
                      <input type="radio" name="choix" value={option.id} className="h-5 w-5 accent-navy" />
                      <span lang="fr-BE">{option.fr}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </fieldset>
            <details className="mt-4">
              <summary className="cursor-pointer py-2 text-link underline">{e.hintLabel}</summary>
              <p className="mt-1 border-l-4 border-gold pl-3">{e.hint}</p>
            </details>
            <button
              type="submit"
              className="mt-4 min-h-11 rounded bg-navy px-5 font-semibold text-ivory hover:bg-ink"
            >
              {e.check}
            </button>
          </form>
        )}
      </Card>

      <p className="mt-6 max-w-2xl text-sm text-muted">{e.source}</p>
      <p className="mt-1 max-w-2xl text-sm text-muted">{e.report}</p>
    </Page>
  );
}
