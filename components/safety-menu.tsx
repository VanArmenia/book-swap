import { blockUser, reportUser } from "@/lib/actions";

const field = "border border-gray-300 rounded px-3 py-2";

export default function SafetyMenu({ userId, swapId, returnTo }: { userId: string; swapId?: string; returnTo: string }) {
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-gray-500">Report or block</summary>
      <div className="mt-2 space-y-4 rounded border border-gray-200 p-3">
        <form action={reportUser} className="flex flex-col gap-2">
          <input type="hidden" name="userId" value={userId} />
          <input type="hidden" name="swapId" value={swapId ?? ""} />
          <input type="hidden" name="returnTo" value={returnTo} />
          <label className="font-medium">Report this person</label>
          <select name="reason" defaultValue="spam">
            <option value="spam">Spam</option>
            <option value="scam">Scam or fake listing</option>
            <option value="harassment">Harassment</option>
            <option value="inappropriate">Inappropriate content</option>
            <option value="other">Something else</option>
          </select>
          <textarea name="details" rows={3} maxLength={1000} placeholder="What happened? (optional)" className={field} />
          <button className="self-start">Send report</button>
        </form>
        <form action={blockUser} className="space-y-1">
          <input type="hidden" name="userId" value={userId} />
          <input type="hidden" name="returnTo" value={returnTo} />
          <p className="text-gray-600">Blocking cancels your open swaps with them. You won&apos;t see each other&apos;s books and can&apos;t message each other.</p>
          <button className="bg-red-700 hover:bg-red-800">Block this person</button>
        </form>
      </div>
    </details>
  );
}
