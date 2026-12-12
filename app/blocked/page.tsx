import Link from "next/link";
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
      <div className="space-y-2">
        <h1 className="page-title">Blocked people</h1>
        <p className="text-gray-600">
          They can&apos;t see your books or contact you, and you won&apos;t see
          theirs.{" "}
          <Link href="/swaps" className="underline">
            Back to swaps
          </Link>
        </p>
      </div>
      {blocks.length === 0 && (
        <p className="card text-center text-gray-600">
          You haven&apos;t blocked anyone.
        </p>
      )}
      <div className="space-y-3">
        {blocks.map((b) => (
          <div
            key={b.id}
            className="card flex items-center justify-between gap-3"
          >
            <p>
              <span className="font-medium">{b.blocked.name}</span>{" "}
              <span className="text-gray-500">· {b.blocked.city}</span>
            </p>
            <form action={unblockUser}>
              <input type="hidden" name="userId" value={b.blocked.id} />
              <button className="btn-outline">Unblock</button>
            </form>
          </div>
        ))}
      </div>
    </>
  );
}
