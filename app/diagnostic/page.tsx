"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { TestId, TestResult } from "@/lib/types";
import { captureFingerprint, sha256 } from "@/lib/device";
import { aggregate } from "@/lib/grade";
import { encodeCertificate } from "@/lib/encode";

import { runCpuTest } from "@/lib/tests/cpu";
import { runMemoryTest } from "@/lib/tests/memory";
import { runGpuTest } from "@/lib/tests/gpu";
import { runBatteryTest } from "@/lib/tests/battery";
import { runNetworkTest } from "@/lib/tests/network";
import { runMotionTest } from "@/lib/tests/motion";
import { runMicrophoneTest } from "@/lib/tests/microphone";

import { InteractiveDisplay } from "@/components/InteractiveDisplay";
import { InteractiveTouch } from "@/components/InteractiveTouch";
import { InteractiveSpeaker } from "@/components/InteractiveSpeaker";
import { InteractiveCamera } from "@/components/InteractiveCamera";

type UiComponent = "display" | "touch" | "speaker" | "camera";
type Step =
  | { kind: "auto"; id: TestId; label: string; run: () => Promise<TestResult> }
  | { kind: "ui"; id: TestId; label: string; component: UiComponent };

export default function DiagnosticPage() {
  const router = useRouter();
  const [started, setStarted] = useState(false);
  const [results, setResults] = useState<TestResult[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [statusLine, setStatusLine] = useState("Ready");
  const [activeUi, setActiveUi] = useState<UiComponent | null>(null);
  const gpuCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const startTime = useRef<number | null>(null);

  // Order matters. Heavier automated tests first so the device is warm when
  // the user picks it up for the interactive phase.
  const steps: Step[] = [
    { kind: "auto", id: "cpu", label: "Stressing CPU…", run: () => runCpuTest(4000) },
    { kind: "auto", id: "memory", label: "Measuring memory bandwidth…", run: () => runMemoryTest() },
    {
      kind: "auto",
      id: "gpu",
      label: "Rendering WebGL benchmark…",
      run: () => runGpuTest(gpuCanvasRef.current!),
    },
    { kind: "auto", id: "battery", label: "Querying battery…", run: () => runBatteryTest() },
    { kind: "auto", id: "network", label: "Sampling network…", run: () => runNetworkTest() },
    { kind: "auto", id: "motion", label: "Listening for motion sensors…", run: () => runMotionTest() },
    { kind: "auto", id: "microphone", label: "Recording microphone…", run: () => runMicrophoneTest() },
    { kind: "ui", id: "display", label: "Display test", component: "display" },
    { kind: "ui", id: "touch", label: "Touch test", component: "touch" },
    { kind: "ui", id: "speaker", label: "Speaker test", component: "speaker" },
    { kind: "ui", id: "camera", label: "Camera test", component: "camera" },
  ];

  useEffect(() => {
    if (!started) return;
    if (currentIdx >= steps.length) {
      finalize(results);
      return;
    }
    const step = steps[currentIdx];
    if (step.kind === "auto") {
      setStatusLine(step.label);
      let cancelled = false;
      (async () => {
        try {
          const r = await step.run();
          if (cancelled) return;
          setResults((prev) => [...prev, r]);
        } catch (e: unknown) {
          if (cancelled) return;
          setResults((prev) => [
            ...prev,
            {
              id: step.id,
              label: step.label,
              status: "fail",
              score: 0,
              durationMs: 0,
              metrics: { error: e instanceof Error ? e.message : "unknown" },
              notes: "Test threw an error",
            },
          ]);
        }
        if (!cancelled) setCurrentIdx((i) => i + 1);
      })();
      return () => {
        cancelled = true;
      };
    } else {
      setActiveUi(step.component);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, currentIdx]);

  const handleUiResult = (r: TestResult) => {
    setActiveUi(null);
    setResults((prev) => [...prev, r]);
    setCurrentIdx((i) => i + 1);
  };

  const finalize = async (rs: TestResult[]) => {
    setStatusLine("Sealing certificate…");
    const device = captureFingerprint();
    const issuedAt = Date.now();
    const { overallScore, overallGrade } = aggregate(rs);
    const seed = JSON.stringify({ device, results: rs, issuedAt });
    const hash = await sha256(seed);
    const cert = {
      version: 1 as const,
      issuedAt,
      device,
      results: rs,
      overallScore,
      overallGrade,
      hash,
    };
    const encoded = await encodeCertificate(cert);
    router.replace(`/certificate?d=${encoded}`);
  };

  const start = () => {
    startTime.current = performance.now();
    setStarted(true);
  };

  const progressPct = Math.round((results.length / steps.length) * 100);

  if (activeUi === "display") return <InteractiveDisplay onDone={handleUiResult} />;
  if (activeUi === "touch") return <InteractiveTouch onDone={handleUiResult} />;
  if (activeUi === "speaker") return <InteractiveSpeaker onDone={handleUiResult} />;
  if (activeUi === "camera") return <InteractiveCamera onDone={handleUiResult} />;

  return (
    <main className="min-h-screen px-6 py-12">
      <canvas ref={gpuCanvasRef} className="hidden" />
      <div className="mx-auto max-w-2xl">
        {!started ? (
          <>
            <h1 className="text-2xl font-semibold">Pre-flight checklist</h1>
            <ul className="mt-6 space-y-3 text-sm text-white/70">
              <li>• Keep the device still and avoid switching apps.</li>
              <li>• Plug in if the battery is below 20%.</li>
              <li>• You&apos;ll be asked for camera and microphone access — this is local-only.</li>
              <li>• The whole run takes about 60 seconds.</li>
            </ul>
            <button
              onClick={start}
              className="glow mt-10 rounded-full bg-accent px-6 py-3 font-semibold text-ink"
            >
              Start 60-second diagnostic
            </button>
          </>
        ) : (
          <>
            <div className="text-xs uppercase tracking-widest text-accent">{statusLine}</div>
            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full bg-accent transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="mt-1 text-xs text-white/40">
              {results.length} of {steps.length} complete
            </div>

            <ol className="mt-8 space-y-2 text-sm">
              {steps.map((s, i) => {
                const r = results[i];
                const isCurrent = i === currentIdx && !r;
                return (
                  <li
                    key={s.id}
                    className={`flex items-center justify-between rounded border px-3 py-2 ${
                      r
                        ? r.status === "pass"
                          ? "border-accent/30 bg-accent/5"
                          : r.status === "warn"
                            ? "border-warn/30 bg-warn/5"
                            : r.status === "skipped"
                              ? "border-white/10 bg-white/[0.02]"
                              : "border-bad/30 bg-bad/5"
                        : isCurrent
                          ? "border-white/30"
                          : "border-white/10"
                    }`}
                  >
                    <span className="text-white/80">{s.label}</span>
                    <span className="text-xs text-white/60">
                      {r
                        ? `${r.status.toUpperCase()} · ${r.score}/100`
                        : isCurrent
                          ? "running…"
                          : "queued"}
                    </span>
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </div>
    </main>
  );
}
