import Link from "next/link";
import { register } from "@/lib/actions";
import { knownCities } from "@/lib/city";
import CityInput from "@/components/city-input";
import { getT } from "@/lib/i18n/server";
import { authError } from "@/lib/i18n/labels";
import { rich } from "@/lib/i18n/rich";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const cities = await knownCities();
  const { t } = await getT();
  return (
    <div className="mx-auto max-w-md space-y-6 py-6">
      <div className="space-y-2 text-center">
        <h1 className="page-title">{t("register.title")}</h1>
        <p className="text-gray-600">{t("register.subtitle")}</p>
      </div>
      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {authError(t, error)}
        </p>
      )}
      <form action={register} className="card form">
        <label className="field">
          {t("register.name")}
          <input name="name" autoComplete="name" required />
        </label>
        <label className="field">
          {t("register.city")}
          <CityInput
            cities={cities}
            placeholder={t("register.cityPlaceholder")}
          />
        </label>
        <label className="field">
          {t("register.email")}
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label className="field">
          {t("register.password")}
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            placeholder={t("register.passwordPlaceholder")}
            required
          />
        </label>
        <p className="muted">
          {rich(t("register.agree"), {
            terms: (c) => (
              <Link href="/terms" className="underline">
                {c}
              </Link>
            ),
            privacy: (c) => (
              <Link href="/privacy" className="underline">
                {c}
              </Link>
            ),
          })}
        </p>
        <button>{t("register.submit")}</button>
      </form>
      <p className="text-center text-sm text-gray-600">
        {rich(t("register.haveAccount"), {
          a: (c) => (
            <Link
              href="/login"
              className="font-medium text-emerald-700 underline"
            >
              {c}
            </Link>
          ),
        })}
      </p>
    </div>
  );
}
