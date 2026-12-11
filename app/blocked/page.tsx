import { db } from "@/lib/db";
import { requireUserId } from "@/lib/session";
import { unblockUser } from "@/lib/actions";
import Notice from "@/components/notice";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const { notice } = await searchParams;
  const me = await requireUserId();
  const blocks = await db.block.findMany({
    where: { blockerId: me },
    include: { blocked: { select: { id: true, name: true, city: true } } },
    orderBy: { createdAt: "desc" },
  });
  return (
    <>
      <Notice code={notice} />
      <h1 className="text-2xl font-bold">Blocked people</h1>
      {blocks.length === 0 && <p>You haven&apos;t blocked anyone.</p>}
      {blocks.map((b) => (
        <div
          key={b.id}
          className="card flex items-center justify-between gap-3"
        >
          <p>
            {b.blocked.name}, {b.blocked.city}
          </p>
          <form action={unblockUser}>
            <input type="hidden" name="userId" value={b.blocked.id} />
            <button>Unblock</button>
          </form>
        </div>
      ))}
    </>
  );
}
