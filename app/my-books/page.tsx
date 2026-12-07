import { db } from "@/lib/db";
import { requireUserId } from "@/lib/session";
import { deleteBook } from "@/lib/actions";
import { bookImage } from "@/lib/ratings";
import BookForm from "@/components/book-form";

export default async function Page() {
  const ownerId = await requireUserId();
  const books = await db.book.findMany({ where: { ownerId }, orderBy: { createdAt: "desc" } });
  return (<>
    <h1 className="text-2xl font-bold">My books</h1>
    <BookForm />
    {books.map((b) => {
      const img = bookImage(b);
      return (
        <div key={b.id} className="card">
          <div className="flex gap-3">
            {img && <img src={img} alt="" className="h-24 w-auto rounded" />}
            <p className="font-semibold">{b.title} · {b.author} ({b.status.toLowerCase()})</p>
          </div>
          {b.status === "AVAILABLE" && (<>
            <details><summary>Edit</summary><BookForm book={b} /></details>
            <form action={deleteBook}><input type="hidden" name="id" value={b.id} /><button>Remove</button></form>
          </>)}
        </div>
      );
    })}
  </>);
}
