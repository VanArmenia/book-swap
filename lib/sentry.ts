import type { ErrorEvent } from "@sentry/nextjs";

// Shared Sentry options. Sentry stays off unless a DSN is set.
// We send technical error details only: no cookies, form data, headers or user details.
export function sentryOptions(dsn: string | undefined) {
  return {
    dsn,
    enabled: Boolean(dsn),
    sendDefaultPii: false,
    tracesSampleRate: 0,
    environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
    beforeSend(event: ErrorEvent) {
      if (event.request) {
        delete event.request.cookies;
        delete event.request.data;
        delete event.request.headers;
        delete event.request.query_string;
      }
      delete event.user;
      return event;
    },
  };
}
