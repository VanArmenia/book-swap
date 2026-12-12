import Link from "next/link";
import { login } from "@/lib/actions";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <div className="mx-auto max-w-md space-y-6 py-6">
      <div className="space-y-2 text-center">
        <h1 className="page-title">Welcome back</h1>
        <p className="text-gray-600">Log in to manage your books and swaps.</p>
      </div>
      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
        </p>
      )}
      <form action={login} className="card form">
        <label className="field">
          Email
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label className="field">
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>
        <button>Log in</button>
      </form>
      <p className="text-center text-sm text-gray-600">
        New here?{" "}
        <Link
          href="/register"
          className="font-medium text-emerald-700 underline"
        >
          Join for free
        </Link>
      </p>
    </div>
  );
}
