import Link from "next/link";
import { setLocale } from "@/app/actions";
import type { Dictionary, Locale } from "@/lib/i18n";

const LANGS: { locale: Locale; short: string; name: string }[] = [
  { locale: "nl-BE", short: "NL", name: "Nederlands" },
  { locale: "fr-BE", short: "FR", name: "Français" },
];

export function SiteHeader({ t, locale }: { t: Dictionary; locale: Locale }) {
  const links = [
    { href: "/", label: t.nav.home },
    { href: "/prototype/parcours", label: t.nav.parcours },
    { href: "/prototype/lexique", label: t.nav.lexique },
    { href: "/prototype/exercice", label: t.nav.exercice },
  ];
  return (
    <header className="on-navy bg-navy text-ivory border-b-4 border-gold">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4">
        {/* Text wordmark only. The approved logo replaces it once supplied in assets/brand/. */}
        <Link href="/" className="font-serif text-2xl text-ivory no-underline" lang="fr-BE">
          FrançaisJuridique<span className="text-gold">.be</span>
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
                "min-h-11 min-w-11 rounded border px-3 text-sm font-semibold " +
                (lang.locale === locale
                  ? "border-ivory bg-ivory text-navy"
                  : "border-ivory/60 text-ivory hover:bg-ivory/10")
              }
            >
              {lang.short}
            </button>
          ))}
        </form>
      </div>
      <nav aria-label={t.nav.label} className="mx-auto max-w-5xl px-5 pb-3">
        <ul className="flex flex-wrap gap-x-6 gap-y-1">
          {links.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="inline-block py-2 text-ivory underline-offset-4">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
