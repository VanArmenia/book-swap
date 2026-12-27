import type { Locale } from "./config";
import type { T } from "./translate";
import type { MessageKey } from "./types";

// Language names stored with books -> language codes, so the browser can name them in any language
const CODES: Record<string, string> = {
  English: "en",
  German: "de",
  French: "fr",
  Spanish: "es",
  Italian: "it",
  Portuguese: "pt",
  Dutch: "nl",
  Polish: "pl",
  Russian: "ru",
  Ukrainian: "uk",
  Turkish: "tr",
  Arabic: "ar",
  Chinese: "zh",
  Japanese: "ja",
};

export function bookLanguage(name: string, locale: Locale, t: T): string {
  const code = CODES[name];
  if (!code) return t("lang.Other");
  try {
    const label = new Intl.DisplayNames([locale], { type: "language" }).of(
      code,
    );
    return label
      ? label.charAt(0).toLocaleUpperCase(locale) + label.slice(1)
      : name;
  } catch {
    return name;
  }
}

// Stored values stay in English; these show them in the person's language
export const condition = (t: T, v: string) => t(`cond.${v}` as MessageKey);
export const genre = (t: T, v: string) => t(`genre.${v}` as MessageKey);

// Our own sign-in problems arrive as short codes; messages from the login service are shown as they are
const AUTH_CODES = ["check_details", "signup_failed", "signin_failed"] as const;
export const authError = (t: T, error: string) =>
  (AUTH_CODES as readonly string[]).includes(error)
    ? t(`auth.err.${error}` as MessageKey)
    : error;
