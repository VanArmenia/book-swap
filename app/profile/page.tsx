import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { saveProfile, deleteAccount, logout } from "@/lib/actions";
import { ratingsFor } from "@/lib/ratings";
import { knownCities } from "@/lib/city";
import CityInput from "@/components/city-input";
import Notice from "@/components/notice";
import { getT } from "@/lib/i18n/server";
import { rich } from "@/lib/i18n/rich";
import type { T } from "@/lib/i18n/translate";

function Stat({
  href,
  value,
  label,
  hint,
}: {
  href: string;
  value: string | number;
  label: string;
  hint?: string;
}) {
  return (
    <Link
      href={href}
      className="card space-y-1 p-4 transition hover:bg-gray-100"
    >
      <p className="font-serif text-3xl leading-none">{value}</p>
      <p className="text-sm font-medium text-gray-700">{label}</p>
      {hint && <p className="muted">{hint}</p>}
    </Link>
  );
}

function DeleteForm({ email, t }: { email: string; t: T }) {
  return (
    <form action={deleteAccount} className="card form bg-white">
      {/* Gives password managers a username to fill, so they leave the confirmation box alone */}
      <input
        type="text"
        name="username"
        value={email}
        autoComplete="username"
        readOnly
        tabIndex={-1}
        aria-hidden
        className="sr-only"
      />
      <label className="field">
        {t("profile.delete.confirmLabel")}
        <input
          name="confirm"
          placeholder="DELETE"
          autoComplete="off"
          data-1p-ignore
          data-lpignore="true"
          data-form-type="other"
          required
          className="border-red-300"
        />
      </label>
      <label className="field">
        {t("profile.delete.password")}
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </label>
      <button className="self-start bg-red-700 hover:bg-red-800">
        {t("profile.delete.submit")}
      </button>
    </form>
  );
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const { notice } = await searchParams;
  const user = await requireUser();
  const { t } = await getT();
  const profile = await db.profile.findUnique({ where: { id: user.id } });

  const cities = await knownCities();
  // Data already removed but the login could not be deleted: let the person finish
  if (profile?.deletedAt) {
    return (
      <div className="mx-auto max-w-md space-y-6 py-6">
        <Notice code={notice} />
        <div className="space-y-2 text-center">
          <h1 className="page-title">{t("profile.finishTitle")}</h1>
          <p className="text-gray-600">{t("profile.finishText")}</p>
        </div>
        <DeleteForm email={user.email} t={t} />
      </div>
    );
  }

  // No profile yet: short first-time setup
  if (!profile) {
    return (
      <div className="mx-auto max-w-md space-y-6 py-6">
        <div className="space-y-2 text-center">
          <h1 className="page-title">{t("profile.setupTitle")}</h1>
          <p className="text-gray-600">{t("profile.setupText")}</p>
        </div>
        <form action={saveProfile} className="card form">
          <label className="field">
            {t("profile.name")}
            <input
              name="name"
              defaultValue={user.name}
              maxLength={200}
              required
            />
          </label>
          <label className="field">
            {t("profile.city")}
            <CityInput cities={cities} />
          </label>
          <label className="field">
            {t("profile.aboutOptional")}
            <textarea
              name="bio"
              rows={3}
              maxLength={500}
              placeholder={t("profile.bioPlaceholderSetup")}
            />
          </label>
          <button>{t("profile.saveContinue")}</button>
        </form>
      </div>
    );
  }

  const me = user.id;
  const mine = { OR: [{ requesterId: me }, { requested: { ownerId: me } }] };
  const [listed, available, sent, received, active, completed, ratings] =
    await Promise.all([
      db.book.count({ where: { ownerId: me } }),
      db.book.count({ where: { ownerId: me, status: "AVAILABLE" } }),
      db.swapRequest.count({ where: { requesterId: me, status: "PENDING" } }),
      db.swapRequest.count({
        where: { requested: { ownerId: me }, status: "PENDING" },
      }),
      db.swapRequest.count({ where: { ...mine, status: "ACCEPTED" } }),
      db.swapRequest.count({ where: { ...mine, status: "COMPLETED" } }),
      ratingsFor([me]),
    ]);
  const rating = ratings.get(me);

  return (
    <>
      <Notice code={notice} />
      <section className="card flex flex-wrap items-center gap-4">
        <span
          aria-hidden
          className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-serif text-3xl text-emerald-800"
        >
          {profile.name.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <h1 className="page-title">{profile.name}</h1>
          <p className="text-gray-600">{profile.city}</p>
        </div>
        <Link
          href={`/users/${me}`}
          className="btn-outline w-full justify-center sm:w-auto"
        >
          {t("profile.viewPublic")}
        </Link>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl">{t("profile.activity")}</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <Stat
            href="/my-books"
            value={listed}
            label={t("profile.booksListed")}
            hint={t("profile.availableHint", { count: available })}
          />
          <Stat
            href="/swaps"
            value={sent + received}
            label={t("profile.pendingRequests")}
            hint={t("profile.pendingHint", { received, sent })}
          />
          <Stat href="/swaps" value={active} label={t("profile.activeSwaps")} />
          <Stat
            href="/swaps"
            value={completed}
            label={t("profile.completedSwaps")}
          />
          <Stat
            href={`/users/${me}`}
            value={rating ? rating.avg.toFixed(1) : "–"}
            label={t("profile.rating")}
            hint={
              rating
                ? t("profile.reviews", { count: rating.count })
                : t("profile.noReviews")
            }
          />
        </div>
      </section>

      {/* On phones the header has no room for "Log out", so it lives here */}
      <form action={logout} className="sm:hidden">
        <button className="btn-outline w-full">{t("nav.logout")}</button>
      </form>

      <div className="grid items-start gap-6 md:grid-cols-[1fr_20rem]">
        <section className="card">
          <h2 className="font-serif text-xl">{t("profile.details")}</h2>
          <form action={saveProfile} className="form">
            <label className="field">
              {t("profile.name")}
              <input
                name="name"
                defaultValue={profile.name}
                maxLength={200}
                required
              />
            </label>
            <label className="field">
              {t("profile.city")}
              <CityInput cities={cities} defaultValue={profile.city} />
            </label>
            <label className="field">
              {t("profile.about")}
              <textarea
                name="bio"
                rows={4}
                maxLength={500}
                defaultValue={profile.bio ?? ""}
                placeholder={t("profile.bioPlaceholder")}
              />
            </label>
            <p className="muted">{t("profile.publicNote")}</p>
            <button className="self-start">{t("profile.save")}</button>
          </form>
        </section>

        <section className="card">
          <h2 className="font-serif text-xl">{t("profile.account")}</h2>
          <p className="text-sm">
            <span className="text-gray-500">{t("profile.email")}</span>
            <br />
            {user.email}
          </p>
          <p className="muted">{t("profile.emailNote")}</p>
          <p className="border-t border-gray-200 pt-3 text-sm">
            <Link href="/blocked" className="underline">
              {t("blocked.title")}
            </Link>
          </p>
        </section>
      </div>

      <section className="rounded-2xl border border-red-200 bg-red-50/50 p-5">
        <details>
          <summary className="cursor-pointer font-medium text-red-800">
            {t("profile.delete.summary")}
          </summary>
          <div className="mt-4 space-y-4">
            <div className="space-y-2 text-sm text-gray-700">
              <p>{rich(t("profile.delete.warn"), { b: (c) => <b>{c}</b> })}</p>
              <ul className="list-disc space-y-1 pl-5">
                <li>{t("profile.delete.l1")}</li>
                <li>{t("profile.delete.l2")}</li>
                <li>{t("profile.delete.l3")}</li>
                <li>{t("profile.delete.l4")}</li>
                <li>{t("profile.delete.l5")}</li>
              </ul>
            </div>
            <DeleteForm email={user.email} t={t} />
          </div>
        </details>
      </section>
    </>
  );
}
