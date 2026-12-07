import { register } from "@/lib/actions";
export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (<>
    <h1 className="text-2xl font-bold">Sign up</h1>
    {error && <p className="text-red-600">{error}</p>}
    <form action={register} className="form">
      <input name="name" placeholder="Name" required />
      <input name="city" placeholder="City" required />
      <input name="email" type="email" placeholder="Email" required />
      <input name="password" type="password" placeholder="Password (8+ characters)" minLength={8} required />
      <button>Create account</button>
    </form>
  </>);
}
