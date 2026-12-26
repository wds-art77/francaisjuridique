import { cookies } from "next/headers";
import { nl } from "./nl-BE";
import { fr } from "./fr-BE";

export const LOCALES = ["nl-BE", "fr-BE"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "nl-BE";
export const LOCALE_COOKIE = "fj_locale";

export type Dictionary = typeof nl;

const dictionaries: Record<Locale, Dictionary> = { "nl-BE": nl, "fr-BE": fr };

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** Interface language chosen explicitly by the visitor. Never inferred. */
export async function getLocale(): Promise<Locale> {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export async function getDictionary(): Promise<{ locale: Locale; t: Dictionary }> {
  const locale = await getLocale();
  return { locale, t: dictionaries[locale] };
}
