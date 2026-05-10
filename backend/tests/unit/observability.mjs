import test from "node:test";
import assert from "node:assert/strict";
import obsPkg from "../../dist/common/observability/observability.service.js";

const { ObservabilityService } = obsPkg;

test("ObservabilityService computes ratios and alerts", () => {
  const svc = new ObservabilityService();
  svc.increment("discover_requests", 10);
  svc.increment("discover_failures", 3);
  const snapshot = svc.getSnapshot();
  assert.equal(snapshot.ratios.discoverFailureRatio, 0.3);
  assert.equal(snapshot.alerts.sourceFailure10mExceeded, true);
});
