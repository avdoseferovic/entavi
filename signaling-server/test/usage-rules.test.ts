import assert from "node:assert/strict";
import test from "node:test";

import {
  isAuthorizedAdmin,
  parseUsagePing,
  usageMetricsForPing,
} from "../src/usage-rules.ts";

test("parseUsagePing accepts a known event and platform", () => {
  assert.deepEqual(parseUsagePing({ event: "app.open", platform: "macos", version: "0.3.1" }), {
    event: "app.open",
    platform: "macos",
    version: "0.3.1",
  });
});

test("parseUsagePing rejects unknown events, platforms and non-objects", () => {
  assert.equal(parseUsagePing({ event: "room.created", platform: "web" }), null);
  assert.equal(parseUsagePing({ event: "app.open", platform: "android" }), null);
  assert.equal(parseUsagePing(null), null);
  assert.equal(parseUsagePing("app.open"), null);
});

test("parseUsagePing drops malformed versions and ignores extra fields", () => {
  const ping = parseUsagePing({
    event: "app.open",
    platform: "web",
    version: "1.0.0; drop",
    userId: "should-not-be-kept",
  });
  assert.deepEqual(ping, { event: "app.open", platform: "web", version: null });
});

test("usageMetricsForPing expands to total, platform and version counters", () => {
  assert.deepEqual(
    usageMetricsForPing({ event: "app.open", platform: "windows", version: "0.3.1" }),
    ["app.open", "app.open.windows", "app.open.windows.0.3.1"],
  );
  assert.deepEqual(
    usageMetricsForPing({ event: "app.open", platform: "web", version: null }),
    ["app.open", "app.open.web"],
  );
});

test("isAuthorizedAdmin requires a configured token and exact bearer match", () => {
  assert.equal(isAuthorizedAdmin("Bearer secret", "secret"), true);
  assert.equal(isAuthorizedAdmin("Bearer secreT", "secret"), false);
  assert.equal(isAuthorizedAdmin("Bearer secret", undefined), false);
  assert.equal(isAuthorizedAdmin(undefined, "secret"), false);
});
