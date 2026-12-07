import { saveProfile } from "@/lib/actions";
import { requireUser } from "@/lib/session";
export default async function Page() {
  await requireUser();
  return (<>
    <h1 className="text-2xl font-bold">Your city</h1>
    <form action={saveProfile} className="form">
      <input name="city" placeholder="City" required />
      <button>Save</button>
    </form>
  </>);
}
