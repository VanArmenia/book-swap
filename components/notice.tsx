import { isNotice } from "@/lib/notices";
import { getT } from "@/lib/i18n/server";

export default async function Notice({ code }: { code?: string }) {
  if (!isNotice(code)) return null;
  const { t } = await getT();
  return (
    <p
      role="status"
      className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
    >
      {t(`notice.${code}`)}
    </p>
  );
}
