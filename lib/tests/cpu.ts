import type { TestResult } from "../types";

// Tight integer hash loop — a deterministic CPU workload.
// We count ops/sec across a fixed wall-clock window, then grade.
export async function runCpuTest(durationMs = 4000): Promise<TestResult> {
  const start = performance.now();
  const end = start + durationMs;
  let ops = 0;
  let acc = 0x811c9dc5 | 0;

  // Hot loop in batches so we can re-check the clock cheaply.
  while (performance.now() < end) {
    for (let i = 0; i < 50000; i++) {
      acc = Math.imul(acc ^ i, 16777619) | 0;
      acc = (acc << 13) | (acc >>> 19);
    }
    ops += 50000;
  }
  const elapsed = performance.now() - start;
  const mops = ops / elapsed / 1000; // millions of ops per second

  // Calibrated against typical 2020+ devices.
  // High-end phone/laptop: ~80-200 Mops/s; budget: 20-50; degraded: <15.
  const score = Math.min(100, Math.round((mops / 120) * 100));
  const status = score >= 60 ? "pass" : score >= 30 ? "warn" : "fail";

  // Prevent dead-code elimination of the loop.
  if (acc === 1234567890) console.log(acc);

  return {
    id: "cpu",
    label: "CPU performance",
    status,
    score,
    durationMs: Math.round(elapsed),
    metrics: {
      mopsPerSec: Number(mops.toFixed(2)),
      ops,
      logicalCores: navigator.hardwareConcurrency || 0,
    },
  };
}
