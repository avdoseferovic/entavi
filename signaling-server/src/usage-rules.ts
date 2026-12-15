// Pure rules for anonymous usage counters. No identifiers, IPs or room data are
// ever accepted or stored - only aggregate daily counts per metric name.

export const USAGE_EVENTS = ["app.open"] as const;
export const USAGE_PLATFORMS = ["web", "macos", "windows", "linux"] as const;

export type UsageEvent = (typeof USAGE_EVENTS)[number];
export type UsagePlatform = (typeof USAGE_PLATFORMS)[number];

export interface UsagePing {
  event: UsageEvent;
  platform: UsagePlatform;
  version: string | null;
}

const VERSION_PATTERN = /^\d{1,3}\.\d{1,3}\.\d{1,3}$/;
const METRIC_PATTERN = /^[a-z][a-z0-9_.-]{1,63}$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function parseUsagePing(input: unknown): UsagePing | null {
  if (typeof input !== "object" || input === null) return null;
  const body = input as Record<string, unknown>;
  if (!USAGE_EVENTS.includes(body.event as UsageEvent)) return null;
  if (!USAGE_PLATFORMS.includes(body.platform as UsagePlatform)) return null;
  const version = typeof body.version === "string" && VERSION_PATTERN.test(body.version)
    ? body.version
    : null;
  return {
    event: body.event as UsageEvent,
    platform: body.platform as UsagePlatform,
    version,
  };
}

/** Metric names a ping increments, e.g. app.open, app.open.macos, app.open.macos.0.3.1. */
export function usageMetricsForPing(ping: UsagePing): string[] {
  const metrics = [ping.event, `${ping.event}.${ping.platform}`];
  if (ping.version) metrics.push(`${ping.event}.${ping.platform}.${ping.version}`);
  return metrics;
}

export function isUsageMetric(value: unknown): value is string {
  return typeof value === "string" && METRIC_PATTERN.test(value);
}

export function isUsageDate(value: unknown): value is string {
  return typeof value === "string" && DATE_PATTERN.test(value);
}

export function usageDay(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function isAuthorizedAdmin(header: string | null | undefined, token: string | undefined): boolean {
  if (!token || !header) return false;
  const expected = `Bearer ${token}`;
  if (header.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < header.length; i++) {
    diff |= header.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}
