export const LOCALES = [
  "en",
  "fr",
  "de",
  "es",
  "pl",
  "it",
  "ja",
  "ko",
  "cs",
] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "locale";

// Each language written in itself, for the language switcher
export const LOCALE_NAMES: Record<Locale, string> = {
  en: "English",
  fr: "Français",
  de: "Deutsch",
  es: "Español",
  pl: "Polski",
  it: "Italiano",
  ja: "日本語",
  ko: "한국어",
  cs: "Čeština",
};

export const isLocale = (v: unknown): v is Locale =>
  typeof v === "string" && (LOCALES as readonly string[]).includes(v);

// Used only when the browser's language list has none of our languages and the host tells us the visitor's country
export const COUNTRY_LOCALE: Record<string, Locale> = {
  FR: "fr",
  DE: "de",
  AT: "de",
  LI: "de",
  ES: "es",
  MX: "es",
  AR: "es",
  CO: "es",
  CL: "es",
  PE: "es",
  VE: "es",
  UY: "es",
  EC: "es",
  BO: "es",
  PY: "es",
  PL: "pl",
  IT: "it",
  SM: "it",
  VA: "it",
  JP: "ja",
  KR: "ko",
  CZ: "cs",
};

// "de-AT,de;q=0.9,en;q=0.8" -> "de" (best-ranked language we support)
export function fromAcceptLanguage(
  header: string | null | undefined,
): Locale | null {
  if (!header) return null;
  const ranked = header
    .split(",")
    .map((part, i) => {
      const [tag, ...params] = part.trim().split(";");
      const q = Number(
        params.find((p) => p.trim().startsWith("q="))?.split("=")[1] ?? 1,
      );
      return {
        lang: tag.trim().toLowerCase().split("-")[0],
        q: Number.isFinite(q) ? q : 0,
        i,
      };
    })
    .filter((x) => x.lang && x.lang !== "*" && x.q > 0)
    .sort((a, b) => b.q - a.q || a.i - b.i);
  for (const { lang } of ranked) if (isLocale(lang)) return lang;
  return null;
}
