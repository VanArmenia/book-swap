import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { bookImage, ratingsFor, stars } from "@/lib/ratings";
import { getUser } from "@/lib/session";
import { isBlockedBetween } from "@/lib/blocks";
import Notice from "@/components/notice";
import SafetyMenu from "@/components/safety-menu";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string }>;
}) {
  const { id } = await params;
  const { notice } = await searchParams;
  const me = (await getUser())?.id;
  const user = await db.profile.findUnique({
    where: { id },
    select: {
      name: true,
      city: true,
      books: { where: { status: "AVAILABLE" }, orderBy: { createdAt: "desc" } },
      ratingsReceived: {
        include: { rater: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
        take: 20,
      },
    },
  });
  if (!user || (me && (await isBlockedBetween(me, id)))) notFound();
  const summary = (await ratingsFor([id])).get(id);
  return (
    <>
      <Notice code={notice} />
      <h1 className="text-2xl font-bold">{user.name}</h1>
      <p>
        {user.city} · {stars(summary)}
      </p>
      {me && me !== id && <SafetyMenu userId={id} returnTo={`/users/${id}`} />}
      <h2 className="text-xl font-semibold">Available books</h2>
      {user.books.length === 0 && <p>No books available right now.</p>}
      {user.books.map((b) => {
        const img = bookImage(b);
        return (
          <div key={b.id} className="card flex gap-3">
            {img && <img src={img} alt="" className="h-20 w-auto rounded" />}
            <p>
              {b.title} · {b.author} ({b.condition})
            </p>
          </div>
        );
      })}
      <h2 className="text-xl font-semibold">Reviews</h2>
      {user.ratingsReceived.length === 0 && <p>No reviews yet.</p>}
      {user.ratingsReceived.map((r) => (
        <div key={r.id} className="card">
          <p>
            {"★".repeat(r.score)}
            {"☆".repeat(5 - r.score)} from {r.rater.name}
          </p>
          {r.comment && <p>{r.comment}</p>}
        </div>
      ))}
    </>
  );
}
