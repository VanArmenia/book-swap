import Link from "next/link";
import { requestSwap } from "@/lib/actions";

// "Offer a swap" form for one book, or a hint when the person can't offer yet
export default function OfferForm({ bookId, signedIn, mine }: { bookId: string; signedIn: boolean; mine: { id: string; title: string }[] }) {
  if (mine.length > 0) {
    return (
      <form action={requestSwap} className="flex flex-col gap-2 sm:flex-row">
        <input type="hidden" name="requestedId" value={bookId} />
        <select name="offeredId" aria-label="Book to offer" className="min-w-0 flex-1">{mine.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}</select>
        <button>Offer swap</button>
      </form>
    );
  }
  return (
    <p className="text-sm text-gray-500">
      {signedIn ? <>Add a book to your shelf to offer a swap. <Link href="/my-books" className="underline">Add a book</Link></> : <><Link href="/login" className="underline">Log in</Link> to offer a swap.</>}
    </p>
  );
}
