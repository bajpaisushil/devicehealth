import type { TestResult } from "../types";

interface BatteryManager extends EventTarget {
  level: number;
  charging: boolean;
  chargingTime: number;
  dischargingTime: number;
}

// Battery Status API. iOS Safari removed it, so a graceful skip is expected
// there; on Android/desktop Chromium we get level + charging state.
export async function runBatteryTest(): Promise<TestResult> {
  const start = performance.now();
  const nav = navigator as Navigator & { getBattery?: () => Promise<BatteryManager> };

  if (typeof nav.getBattery !== "function") {
    return {
      id: "battery",
      label: "Battery",
      status: "skipped",
      score: 0,
      durationMs: Math.round(performance.now() - start),
      metrics: { supported: false },
      notes: "Battery API unavailable (iOS / Safari) — cannot verify",
    };
  }

  const bm = await nav.getBattery();
  const level = bm.level;
  const charging = bm.charging;
  const chargingTime = bm.chargingTime;
  const dischargingTime = bm.dischargingTime;

  // We don't have absolute capacity from the browser, but we can flag
  // pathological cases: device claims 0% while discharging, or instant drain.
  let score = Math.round(level * 100);
  let status: TestResult["status"] = "pass";
  let notes: string | undefined;

  if (level < 0.05 && !charging) {
    status = "warn";
    notes = "Battery is nearly empty — charge before final certificate";
  } else if (!charging && Number.isFinite(dischargingTime) && dischargingTime < 600) {
    status = "fail";
    score = Math.min(score, 30);
    notes = "Discharge rate suggests degraded battery";
  }

  return {
    id: "battery",
    label: "Battery",
    status,
    score,
    durationMs: Math.round(performance.now() - start),
    metrics: {
      levelPct: Math.round(level * 100),
      charging,
      chargingTimeSec: Number.isFinite(chargingTime) ? chargingTime : -1,
      dischargingTimeSec: Number.isFinite(dischargingTime) ? dischargingTime : -1,
    },
    notes,
  };
}
