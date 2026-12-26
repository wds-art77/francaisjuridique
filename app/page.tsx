import Link from "next/link";
import { Card, DemoTag, Page } from "@/components/ui";
import { Tricolore } from "@/components/site-header";
import { getDictionary } from "@/lib/i18n";

export default async function HomePage() {
  const { t } = await getDictionary();
  const h = t.home;
  return (
    <>
      <section className="border-b border-rule">
        <div className="mx-auto max-w-5xl px-5 py-14 sm:py-20">
          <p className="text-sm font-semibold uppercase tracking-widest text-navy">{h.eyebrow}</p>
          <h1 className="mt-4 max-w-3xl text-4xl sm:text-5xl">{h.title}</h1>
          <Tricolore className="mt-6 h-1 w-40" />
          <p className="mt-6 max-w-2xl text-lg">{h.lead}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/prototype/exercice"
              className="inline-flex min-h-11 items-center rounded bg-navy px-5 font-semibold text-ivory no-underline hover:bg-ink"
            >
              {h.ctaPreview}
            </Link>
            <Link
              href="/prototype/lexique"
              className="inline-flex min-h-11 items-center rounded border border-navy px-5 font-semibold text-navy no-underline hover:bg-white"
            >
              {h.ctaLexique}
            </Link>
          </div>
        </div>
      </section>

      <Page>
        <section aria-labelledby="purpose">
          <h2 id="purpose" className="text-3xl">
            {h.purposeTitle}
          </h2>
          <ul className="mt-6 grid gap-4 md:grid-cols-3">
            {h.purpose.map((item) => (
              <li key={item.title}>
                <Card className="h-full">
                  <h3 className="text-xl">{item.title}</h3>
                  <p className="mt-2">{item.text}</p>
                </Card>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="modules" className="mt-14">
          <h2 id="modules" className="text-3xl">
            {h.modulesTitle}
          </h2>
          <p className="mt-2 text-muted">{h.modulesNote}</p>
          <ol className="mt-6 grid gap-4 md:grid-cols-3">
            {t.modules.map((module, index) => (
              <li key={module.fr}>
                <Card className="h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif text-3xl text-navy">{index + 1}</span>
                    <DemoTag>Demo</DemoTag>
                  </div>
                  <h3 className="mt-3 text-xl" lang="fr-BE">
                    {module.fr}
                  </h3>
                  <p className="text-muted" lang="nl-BE">
                    {module.nl}
                  </p>
                  <dl className="mt-4 space-y-2 text-sm">
                    <div>
                      <dt className="font-semibold">{h.moduleOutcome}</dt>
                      <dd>{module.outcome}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold">{h.moduleTask}</dt>
                      <dd>{module.task}</dd>
                    </div>
                  </dl>
                </Card>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="cycle" className="mt-14">
          <h2 id="cycle" className="text-3xl">
            {h.cycleTitle}
          </h2>
          <ol className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {h.cycle.map((step, index) => (
              <li key={step} className="flex gap-3 border-t border-rule pt-3">
                <span className="font-serif text-xl text-navy">{index + 1}.</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="access" className="mt-14">
          <Card>
            <h2 id="access" className="text-2xl">
              {h.accessTitle}
            </h2>
            <p className="mt-2 max-w-2xl">{h.access}</p>
            <Link
              href="/connexion"
              className="mt-4 inline-flex min-h-11 items-center rounded border border-navy px-5 font-semibold text-navy no-underline hover:bg-ivory"
            >
              {t.account.login}
            </Link>
          </Card>
        </section>

        <div className="mt-14 grid gap-8 md:grid-cols-3">
          <section aria-labelledby="privacy">
            <h2 id="privacy" className="text-xl">
              {h.privacyTitle}
            </h2>
            <p className="mt-2 text-sm">{h.privacy}</p>
          </section>
          <section aria-labelledby="a11y">
            <h2 id="a11y" className="text-xl">
              {h.a11yTitle}
            </h2>
            <p className="mt-2 text-sm">{h.a11y}</p>
          </section>
          <section aria-labelledby="contact">
            <h2 id="contact" className="text-xl">
              {h.contactTitle}
            </h2>
            <p className="mt-2 text-sm">{h.contact}</p>
          </section>
        </div>
      </Page>
    </>
  );
}
