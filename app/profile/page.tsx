import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { saveProfile, deleteAccount } from "@/lib/actions";
import { ratingsFor } from "@/lib/ratings";
import { knownCities } from "@/lib/city";
import CityInput from "@/components/city-input";
import Notice from "@/components/notice";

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

function DeleteForm({ email }: { email: string }) {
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
        Type DELETE to confirm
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
        Your password
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </label>
      <button className="self-start bg-red-700 hover:bg-red-800">
        Permanently delete my account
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
  const profile = await db.profile.findUnique({ where: { id: user.id } });

  const cities = await knownCities();
  // Data already removed but the login could not be deleted: let the person finish
  if (profile?.deletedAt) {
    return (
      <div className="mx-auto max-w-md space-y-6 py-6">
        <Notice code={notice} />
        <div className="space-y-2 text-center">
          <h1 className="page-title">Finish deleting your account</h1>
          <p className="text-gray-600">
            Your BookSwap data is already removed. Enter your password to delete
            your login too.
          </p>
        </div>
        <DeleteForm email={user.email} />
      </div>
    );
  }

  // No profile yet: short first-time setup
  if (!profile) {
    return (
      <div className="mx-auto max-w-md space-y-6 py-6">
        <div className="space-y-2 text-center">
          <h1 className="page-title">Set up your profile</h1>
          <p className="text-gray-600">
            Your city helps other readers find books near them. One last step
            before you can list books.
          </p>
        </div>
        <form action={saveProfile} className="card form">
          <label className="field">
            Name
            <input
              name="name"
              defaultValue={user.name}
              maxLength={200}
              required
            />
          </label>
          <label className="field">
            City
            <CityInput cities={cities} />
          </label>
          <label className="field">
            About you (optional)
            <textarea
              name="bio"
              rows={3}
              maxLength={500}
              placeholder="What do you like to read?"
            />
          </label>
          <button>Save and continue</button>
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
          View public profile
        </Link>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl">Your activity</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <Stat
            href="/my-books"
            value={listed}
            label="Books listed"
            hint={`${available} available`}
          />
          <Stat
            href="/swaps"
            value={sent + received}
            label="Pending requests"
            hint={`${received} received · ${sent} sent`}
          />
          <Stat href="/swaps" value={active} label="Active swaps" />
          <Stat href="/swaps" value={completed} label="Completed swaps" />
          <Stat
            href={`/users/${me}`}
            value={rating ? rating.avg.toFixed(1) : "–"}
            label="Rating"
            hint={
              rating
                ? `${rating.count} ${rating.count === 1 ? "review" : "reviews"}`
                : "No reviews yet"
            }
          />
        </div>
      </section>

      <div className="grid items-start gap-6 md:grid-cols-[1fr_20rem]">
        <section className="card">
          <h2 className="font-serif text-xl">Your details</h2>
          <form action={saveProfile} className="form">
            <label className="field">
              Name
              <input
                name="name"
                defaultValue={profile.name}
                maxLength={200}
                required
              />
            </label>
            <label className="field">
              City
              <CityInput cities={cities} defaultValue={profile.city} />
            </label>
            <label className="field">
              About you
              <textarea
                name="bio"
                rows={4}
                maxLength={500}
                defaultValue={profile.bio ?? ""}
                placeholder="What do you like to read? Where can you meet for swaps?"
              />
            </label>
            <p className="muted">
              Name, city and about you are shown on your public profile.
            </p>
            <button className="self-start">Save changes</button>
          </form>
        </section>

        <section className="card">
          <h2 className="font-serif text-xl">Account</h2>
          <p className="text-sm">
            <span className="text-gray-500">Email</span>
            <br />
            {user.email}
          </p>
          <p className="muted">
            Only you see your email. Other readers contact you through the swap
            chat.
          </p>
          <p className="border-t border-gray-200 pt-3 text-sm">
            <Link href="/blocked" className="underline">
              Blocked people
            </Link>
          </p>
        </section>
      </div>

      <section className="rounded-2xl border border-red-200 bg-red-50/50 p-5">
        <details>
          <summary className="cursor-pointer font-medium text-red-800">
            Delete my account
          </summary>
          <div className="mt-4 space-y-4">
            <div className="space-y-2 text-sm text-gray-700">
              <p>
                <b>This can&apos;t be undone.</b> When you delete your account:
              </p>
              <ul className="list-disc space-y-1 pl-5">
                <li>
                  Your name, email, city, bio, listed books, book photos and
                  messages are deleted.
                </li>
                <li>
                  Your open swaps are cancelled, and the other people are
                  emailed.
                </li>
                <li>
                  Completed swaps stay in the other person&apos;s history under
                  &ldquo;Deleted user&rdquo;.
                </li>
                <li>
                  Ratings you gave stay as a score only, without your name or
                  comment.
                </li>
                <li>Safety reports that involve you are kept.</li>
              </ul>
            </div>
            <DeleteForm email={user.email} />
          </div>
        </details>
      </section>
    </>
  );
}
