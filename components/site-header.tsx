import Image from "next/image";
import Link from "next/link";
import { setLocale } from "@/app/actions";
import type { Dictionary, Locale } from "@/lib/i18n";
import logo from "@/public/brand/logo.png";

const LANGS: { locale: Locale; short: string; name: string }[] = [
  { locale: "nl-BE", short: "NL", name: "Nederlands" },
  { locale: "fr-BE", short: "FR", name: "Français" },
];

type Viewer = { role: "student" | "teacher" | "admin" } | null;

export function SiteHeader({ t, locale, viewer }: { t: Dictionary; locale: Locale; viewer: Viewer }) {
  const links = [
    { href: "/", label: t.nav.home },
    viewer
      ? { href: "/dashboard", label: t.account.dashboard }
      : { href: "/prototype/parcours", label: t.nav.parcours },
    { href: "/prototype/lexique", label: t.nav.lexique },
    { href: "/prototype/exercice", label: t.nav.exercice },
    ...(viewer ? [{ href: "/tuteur", label: t.account.tutor }] : []),
    ...(viewer && viewer.role !== "student" ? [{ href: "/enseignant", label: t.account.teacher }] : []),
  ];
  return (
    <header>
      <div className="bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4">
          <Link href="/" className="block">
            <Image
              src={logo}
              alt="FrançaisJuridique.be, le français du droit"
              lang="fr-BE"
              priority
              sizes="(min-width: 640px) 300px, 220px"
              className="h-auto w-[220px] sm:w-[300px]"
            />
          </Link>
          <form action={setLocale} aria-label={t.languageSwitch} className="flex gap-1">
            {LANGS.map((lang) => (
              <button
                key={lang.locale}
                type="submit"
                name="locale"
                value={lang.locale}
                lang={lang.locale}
                aria-label={lang.name}
                aria-pressed={lang.locale === locale}
                className={
                  "min-h-11 min-w-11 rounded border border-navy px-3 text-sm font-semibold " +
                  (lang.locale === locale ? "bg-navy text-ivory" : "text-navy hover:bg-ivory")
                }
              >
                {lang.short}
              </button>
            ))}
          </form>
        </div>
      </div>
      <Tricolore className="h-1" />
      <nav aria-label={t.nav.label} className="on-navy bg-navy">
        <ul className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-1 px-5 py-1">
          {links.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="inline-block py-2 text-ivory underline-offset-4">
                {link.label}
              </Link>
            </li>
          ))}
          <li className="sm:ml-auto">
            {viewer ? (
              <form action="/auth/deconnexion" method="post">
                <button type="submit" className="min-h-11 py-2 text-ivory underline underline-offset-4">
                  {t.account.logout}
                </button>
              </form>
            ) : (
              <Link href="/connexion" className="inline-block py-2 text-ivory underline-offset-4">
                {t.account.login}
              </Link>
            )}
          </li>
        </ul>
      </nav>
    </header>
  );
}

/** Decorative rule taken from the logo: blue, white, red. */
export function Tricolore({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={"flex " + className}>
      <span className="flex-1 bg-[#0b2a7a]" />
      <span className="flex-1 bg-[#e4e4e4]" />
      <span className="flex-1 bg-[#b3121f]" />
    </div>
  );
}
