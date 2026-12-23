import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const config: NextConfig = {
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
};

// No source-map upload and no telemetry: errors are reported, nothing else is sent to Sentry at build time
export default withSentryConfig(config, {
  silent: true,
  telemetry: false,
  sourcemaps: { disable: true },
});
