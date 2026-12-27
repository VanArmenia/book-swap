import Link from "next/link";
import { login } from "@/lib/actions";
import { getT } from "@/lib/i18n/server";
import { authError } from "@/lib/i18n/labels";
import { rich } from "@/lib/i18n/rich";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const { t } = await getT();
  return (
    <div className="mx-auto max-w-md space-y-6 py-6">
      <div className="space-y-2 text-center">
        <h1 className="page-title">{t("login.title")}</h1>
        <p className="text-gray-600">{t("login.subtitle")}</p>
      </div>
      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {authError(t, error)}
        </p>
      )}
      <form action={login} className="card form">
        <label className="field">
          {t("login.email")}
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label className="field">
          {t("login.password")}
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>
        <button>{t("login.submit")}</button>
      </form>
      <p className="text-center text-sm text-gray-600">
        {rich(t("login.newHere"), {
          a: (c) => (
            <Link
              href="/register"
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
