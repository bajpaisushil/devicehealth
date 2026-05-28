import type { TestResult } from "../types";

// Tries to open the mic and observe a non-trivial signal level for ~3s.
// User is asked to speak / make noise during this window.
export async function runMicrophoneTest(): Promise<TestResult> {
  const start = performance.now();
  let stream: MediaStream | null = null;
  let ctx: AudioContext | null = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (e: unknown) {
    return {
      id: "microphone",
      label: "Microphone",
      status: "skipped",
      score: 0,
      durationMs: Math.round(performance.now() - start),
      metrics: { permission: "denied" },
      notes: "Mic permission denied or unavailable",
    };
  }

  try {
    const Ctor = window.AudioContext || (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    ctx = new Ctor!();
    const src = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    src.connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    let peak = 0;
    let sum = 0;
    let samples = 0;

    await new Promise<void>((res) => {
      const t0 = performance.now();
      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let localPeak = 0;
        let localRMS = 0;
        for (let i = 0; i < data.length; i++) {
          const v = Math.abs(data[i] - 128);
          if (v > localPeak) localPeak = v;
          localRMS += v * v;
        }
        localRMS = Math.sqrt(localRMS / data.length);
        peak = Math.max(peak, localPeak);
        sum += localRMS;
        samples++;
        if (performance.now() - t0 < 3000) requestAnimationFrame(tick);
        else res();
      };
      tick();
    });

    const avg = samples ? sum / samples : 0;
    // peak 0-127 (deviation from 128 center). A clear voice spikes >30.
    const score = Math.min(100, Math.round((peak / 60) * 100));
    const status: TestResult["status"] = peak >= 20 ? "pass" : peak >= 5 ? "warn" : "fail";

    return {
      id: "microphone",
      label: "Microphone",
      status,
      score,
      durationMs: Math.round(performance.now() - start),
      metrics: {
        peakAmplitude: peak,
        avgRMS: Number(avg.toFixed(2)),
        sampleRate: ctx.sampleRate,
      },
      notes:
        status === "fail"
          ? "No audio signal detected — mic may be muted, broken, or blocked"
          : undefined,
    };
  } finally {
    stream?.getTracks().forEach((t) => t.stop());
    try {
      await ctx?.close();
    } catch {
      /* ignore */
    }
  }
}
