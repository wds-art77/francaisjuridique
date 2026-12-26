import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Card, Page } from "@/components/ui";
import { getMember } from "@/lib/auth";
import { supabaseConfig } from "@/lib/env";
import { getDictionary } from "@/lib/i18n";
import { requestLoginLink } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.auth.title };
}

type Props = { searchParams: Promise<{ etat?: string | string[] }> };

export default async function ConnexionPage({ searchParams }: Props) {
  const { t } = await getDictionary();
  const a = t.auth;
  const { etat } = await searchParams;
  const configured = supabaseConfig() !== null;
  if (configured && (await getMember())) redirect("/dashboard");

  const messages: Record<string, { text: string; alert: boolean }> = {
    envoye: { text: a.sent, alert: false },
    erreur: { text: a.error, alert: true },
    invalide: { text: a.invalid, alert: true },
    indisponible: { text: a.unavailable, alert: true },
    refuse: { text: a.noAccess, alert: true },
  };
  const message = typeof etat === "string" ? messages[etat] : undefined;

  return (
    <Page>
      <h1 className="text-4xl">{a.title}</h1>
      <p className="mt-3 max-w-xl text-muted">{a.intro}</p>
      <Card className="mt-6 max-w-xl">
        {message ? (
          <p role={message.alert ? "alert" : "status"} className="mb-4 border-l-4 border-gold pl-3 font-semibold">
            {message.text}
          </p>
        ) : null}
        {configured ? (
          <form action={requestLoginLink}>
            <label htmlFor="email" className="block font-semibold">
              {a.email}
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              className="mt-1 min-h-11 w-full rounded border border-muted bg-white px-3"
            />
            <button type="submit" className="mt-4 min-h-11 rounded bg-navy px-5 font-semibold text-ivory hover:bg-ink">
              {a.submit}
            </button>
          </form>
        ) : (
          <p>{a.unavailable}</p>
        )}
      </Card>
    </Page>
  );
}
