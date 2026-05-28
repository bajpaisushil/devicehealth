import type { TestResult } from "../types";

// Accelerometer / DeviceMotion sniff. Doesn't require user prompt on Android;
// iOS needs an explicit permission call inside a user gesture.
export async function runMotionTest(): Promise<TestResult> {
  const start = performance.now();
  const w = window as Window & {
    DeviceMotionEvent?: typeof DeviceMotionEvent & {
      requestPermission?: () => Promise<"granted" | "denied">;
    };
  };

  if (!w.DeviceMotionEvent) {
    return {
      id: "motion",
      label: "Motion sensors",
      status: "skipped",
      score: 0,
      durationMs: Math.round(performance.now() - start),
      metrics: { supported: false },
    };
  }

  if (typeof w.DeviceMotionEvent.requestPermission === "function") {
    try {
      const perm = await w.DeviceMotionEvent.requestPermission();
      if (perm !== "granted") {
        return {
          id: "motion",
          label: "Motion sensors",
          status: "skipped",
          score: 0,
          durationMs: Math.round(performance.now() - start),
          metrics: { permission: perm },
          notes: "User did not grant motion permission",
        };
      }
    } catch {
      // Not in a user-gesture context — skip.
    }
  }

  return new Promise((resolve) => {
    let samples = 0;
    let maxMag = 0;
    let sumMag = 0;
    const handler = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity;
      if (!a || a.x == null || a.y == null || a.z == null) return;
      const m = Math.hypot(a.x, a.y, a.z);
      maxMag = Math.max(maxMag, m);
      sumMag += m;
      samples++;
    };
    window.addEventListener("devicemotion", handler);
    setTimeout(() => {
      window.removeEventListener("devicemotion", handler);
      const elapsed = performance.now() - start;
      if (samples === 0) {
        resolve({
          id: "motion",
          label: "Motion sensors",
          status: "skipped",
          score: 0,
          durationMs: Math.round(elapsed),
          metrics: { samples: 0 },
          notes: "No accelerometer events received",
        });
        return;
      }
      const avg = sumMag / samples;
      // On a still device gravity magnitude ~9.8. We just confirm signal.
      const status: TestResult["status"] = samples >= 10 ? "pass" : "warn";
      resolve({
        id: "motion",
        label: "Motion sensors",
        status,
        score: status === "pass" ? 100 : 60,
        durationMs: Math.round(elapsed),
        metrics: {
          samples,
          avgMag: Number(avg.toFixed(2)),
          peakMag: Number(maxMag.toFixed(2)),
        },
      });
    }, 1500);
  });
}
