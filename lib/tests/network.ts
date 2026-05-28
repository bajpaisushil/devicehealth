import type { TestResult } from "../types";

interface NetInfo {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
}

export async function runNetworkTest(): Promise<TestResult> {
  const start = performance.now();
  const nav = navigator as Navigator & { connection?: NetInfo };
  const c = nav.connection;
  if (!c) {
    return {
      id: "network",
      label: "Network",
      status: "skipped",
      score: 0,
      durationMs: Math.round(performance.now() - start),
      metrics: { supported: false },
      notes: "Network Information API unavailable",
    };
  }
  const downlink = c.downlink ?? 0;
  const rtt = c.rtt ?? 0;
  const score = Math.min(100, Math.round((downlink / 10) * 100));
  const status: TestResult["status"] = downlink >= 2 ? "pass" : downlink >= 0.5 ? "warn" : "fail";
  return {
    id: "network",
    label: "Network",
    status,
    score,
    durationMs: Math.round(performance.now() - start),
    metrics: {
      effectiveType: c.effectiveType || "unknown",
      downlinkMbps: downlink,
      rttMs: rtt,
      saveData: !!c.saveData,
    },
  };
}
