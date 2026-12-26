import type { Locale } from "../config";
import type { Dictionary } from "../types";
import { en } from "./en";
import { fr } from "./fr";
import { de } from "./de";
import { es } from "./es";
import { pl } from "./pl";
import { it } from "./it";
import { ja } from "./ja";
import { ko } from "./ko";
import { cs } from "./cs";

export const dictionaries: Record<Locale, Dictionary> = {
  en,
  fr,
  de,
  es,
  pl,
  it,
  ja,
  ko,
  cs,
};

// Texts the browser-side components need (keys starting with "c."), in the person's language with English as fallback
export function clientMessages(locale: Locale): Record<string, string> {
  const pick = (d: Record<string, string | undefined>) =>
    Object.fromEntries(
      Object.entries(d).filter(
        ([k, v]) => k.startsWith("c.") && v !== undefined,
      ),
    ) as Record<string, string>;
  return { ...pick(en), ...pick(dictionaries[locale]) };
}
