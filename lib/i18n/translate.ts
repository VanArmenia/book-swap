import type { Locale } from "./config";
import type { MessageKey } from "./types";
import { en } from "./messages/en";

type Table = Record<string, string | undefined>;
export type Vars = Record<string, string | number>;
export type T = (key: MessageKey, vars?: Vars) => string;

function lookup(tables: Table[], key: string, rule?: string) {
  const candidates = rule ? [`${key}_${rule}`, `${key}_other`, key] : [key];
  for (const table of tables)
    for (const k of candidates) if (table[k] !== undefined) return table[k]!;
  return undefined;
}

// Finds the text for a key in the person's language, else in English; fills in {placeholders} and picks the right plural form
export function translate(
  locale: Locale,
  table: Table,
  key: MessageKey,
  vars?: Vars,
): string {
  const count = typeof vars?.count === "number" ? vars.count : undefined;
  const rule =
    count === undefined
      ? undefined
      : new Intl.PluralRules(locale).select(count);
  const text = lookup([table, en], key, rule) ?? key;
  return vars
    ? text.replace(/\{(\w+)\}/g, (m, name: string) =>
        name in vars ? String(vars[name]) : m,
      )
    : text;
}

export const makeT =
  (locale: Locale, table: Table): T =>
  (key, vars) =>
    translate(locale, table, key, vars);
