import { cache } from "react";
import { cookies, headers } from "next/headers";
import {
  COUNTRY_LOCALE,
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  fromAcceptLanguage,
  isLocale,
  type Locale,
} from "./config";
import { dictionaries } from "./messages";
import { makeT } from "./translate";

// Order: the language the person picked, then their browser's language list,
// then their country (if the host provides it), then English.
export const getLocale = cache(async (): Promise<Locale> => {
  const chosen = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(chosen)) return chosen;
  const h = await headers();
  const fromBrowser = fromAcceptLanguage(h.get("accept-language"));
  if (fromBrowser) return fromBrowser;
  const country = (
    h.get("x-vercel-ip-country") ??
    h.get("cf-ipcountry") ??
    ""
  ).toUpperCase();
  return COUNTRY_LOCALE[country] ?? DEFAULT_LOCALE;
});

export async function getT() {
  const locale = await getLocale();
  return { t: makeT(locale, dictionaries[locale]), locale };
}
