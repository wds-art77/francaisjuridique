import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/source-serif-4";
import "@fontsource-variable/inter";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { cookies } from "next/headers";
import { getMember } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return {
    title: { default: "FrançaisJuridique.be", template: "%s · FrançaisJuridique.be" },
    description: t.brandTagline,
    robots: { index: false, follow: false },
  };
}

export const viewport: Viewport = { themeColor: "#172b44" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { locale, t } = await getDictionary();
  // Only ask the auth server when a session cookie is present.
  const hasSession = (await cookies()).getAll().some((c) => c.name.startsWith("sb-"));
  const member = hasSession ? await getMember() : null;
  return (
    <html lang={locale}>
      <body className="flex min-h-screen flex-col">
        <a href="#contenu" className="skip-link">
          {t.skip}
        </a>
        <SiteHeader t={t} locale={locale} viewer={member ? { role: member.role } : null} />
        <p role="note" className="border-b border-rule bg-white px-5 py-2 text-center text-sm">
          {t.banner}
        </p>
        <main id="contenu" className="flex-1">
          {children}
        </main>
        <footer className="border-t border-rule">
          <div className="mx-auto max-w-5xl px-5 py-8 text-sm text-muted">
            <p>{t.footer.independence}</p>
            <p className="mt-1">{t.footer.prototype}</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
