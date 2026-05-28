import type { TestResult } from "../types";

// Memory bandwidth: allocate a large typed array and stream-copy it.
// Failures here surface bad RAM or aggressively throttled mobile devices.
export async function runMemoryTest(): Promise<TestResult> {
  const start = performance.now();
  const sizeMB = 32;
  const N = (sizeMB * 1024 * 1024) / 4;
  let copies = 0;
  let bytesMoved = 0;
  let checksum = 0;

  try {
    const src = new Uint32Array(N);
    const dst = new Uint32Array(N);
    for (let i = 0; i < N; i += 4096) src[i] = i;

    const budgetMs = 1500;
    const t0 = performance.now();
    while (performance.now() - t0 < budgetMs) {
      dst.set(src);
      copies++;
      bytesMoved += N * 4;
      checksum ^= dst[0] ^ dst[N - 1];
    }
  } catch (e) {
    return {
      id: "memory",
      label: "Memory bandwidth",
      status: "fail",
      score: 0,
      durationMs: Math.round(performance.now() - start),
      metrics: { allocated: false },
      notes: "Allocation failed — low or fragmented RAM",
    };
  }

  const elapsed = performance.now() - start;
  const gbPerSec = bytesMoved / 1e9 / (elapsed / 1000);
  // Reference: desktop DDR4 ~8-20 GB/s seen from JS; mobile ~2-6 GB/s.
  const score = Math.min(100, Math.round((gbPerSec / 8) * 100));
  const status = score >= 50 ? "pass" : score >= 25 ? "warn" : "fail";

  if (checksum === 999999) console.log(checksum);

  return {
    id: "memory",
    label: "Memory bandwidth",
    status,
    score,
    durationMs: Math.round(elapsed),
    metrics: {
      gbPerSec: Number(gbPerSec.toFixed(2)),
      copies,
      bufferMB: sizeMB,
    },
  };
}
