import Link from "next/link";
import { db } from "@/lib/db";
import { requireUserId } from "@/lib/session";
import { unblockUser } from "@/lib/actions";
import Notice from "@/components/notice";
import { getT } from "@/lib/i18n/server";
import { rich } from "@/lib/i18n/rich";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const { notice } = await searchParams;
  const me = await requireUserId();
  const { t } = await getT();
  const blocks = await db.block.findMany({
    where: { blockerId: me },
    include: { blocked: { select: { id: true, name: true, city: true } } },
    orderBy: { createdAt: "desc" },
  });
  return (
    <>
      <Notice code={notice} />
      <div className="space-y-2">
        <h1 className="page-title">{t("blocked.title")}</h1>
        <p className="text-gray-600">
          {rich(t("blocked.text"), {
            a: (c) => (
              <Link href="/swaps" className="underline">
                {c}
              </Link>
            ),
          })}
        </p>
      </div>
      {blocks.length === 0 && (
        <p className="card text-center text-gray-600">{t("blocked.none")}</p>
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
              <button className="btn-outline">{t("blocked.unblock")}</button>
            </form>
          </div>
        ))}
      </div>
    </>
  );
}
