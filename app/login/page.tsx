import { login } from "@/lib/actions";
export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (<>
    <h1 className="text-2xl font-bold">Log in</h1>
    {error && <p className="text-red-600">{error}</p>}
    <form action={login} className="form">
      <input name="email" type="email" placeholder="Email" required />
      <input name="password" type="password" placeholder="Password" required />
      <button>Log in</button>
    </form>
  </>);
}
