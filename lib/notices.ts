// Short codes in the URL map to fixed, translated messages, so a crafted link can't show arbitrary text.
export const NOTICE_CODES = [
  "unavailable",
  "limit_pending",
  "limit_owner",
  "limit_daily",
  "limit_messages",
  "limit_reports",
  "cannot_message",
  "blocked",
  "unblocked",
  "saved",
  "deleted",
  "delete_confirm",
  "delete_password",
  "delete_login_failed",
  "limit_wishes",
  "reported",
] as const;

export type NoticeCode = (typeof NOTICE_CODES)[number];
export const isNotice = (code?: string): code is NoticeCode =>
  (NOTICE_CODES as readonly string[]).includes(code ?? "");
