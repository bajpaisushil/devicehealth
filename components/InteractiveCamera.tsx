"use client";

import { useEffect, useRef, useState } from "react";
import type { TestResult } from "@/lib/types";

export function InteractiveCamera({ onDone }: { onDone: (r: TestResult) => void }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const start = useRef(performance.now());
  const [error, setError] = useState<string | null>(null);
  const [brightness, setBrightness] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = s;
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          await videoRef.current.play();
        }
        sampleBrightness();
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Camera permission denied");
      }
    })();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sampleBrightness = () => {
    const v = videoRef.current;
    const c = canvasRef.current;
    if (!v || !c) return;
    const w = (c.width = 64);
    const h = (c.height = 64);
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(v, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;
    let sum = 0;
    for (let i = 0; i < data.length; i += 4) {
      sum += (data[i] + data[i + 1] + data[i + 2]) / 3;
    }
    setBrightness(Math.round(sum / (w * h)));
  };

  const skip = (msg: string) => {
    onDone({
      id: "camera",
      label: "Camera",
      status: "skipped",
      score: 0,
      durationMs: Math.round(performance.now() - start.current),
      metrics: { error: msg },
      notes: msg,
    });
  };

  const confirm = (ok: boolean) => {
    onDone({
      id: "camera",
      label: "Camera",
      status: ok ? "pass" : "fail",
      score: ok ? 100 : 0,
      durationMs: Math.round(performance.now() - start.current),
      metrics: {
        avgBrightness: brightness ?? -1,
        sellerConfirmedImage: ok,
      },
      notes: ok ? undefined : "Seller reported the camera image was not clear",
    });
  };

  if (error) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-ink p-6 text-center">
        <div className="text-xs uppercase tracking-widest text-warn">Camera unavailable</div>
        <div className="mt-3 max-w-sm text-sm text-white/70">{error}</div>
        <button
          onClick={() => skip(error)}
          className="mt-6 rounded border border-white/20 px-4 py-2 text-sm"
        >
          Skip camera test
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-ink p-6">
      <div className="text-xs uppercase tracking-widest text-accent">Camera test</div>
      <video
        ref={videoRef}
        playsInline
        muted
        onLoadedData={sampleBrightness}
        className="mt-4 max-h-[50vh] w-full max-w-md rounded-lg border border-white/10 bg-black"
      />
      <canvas ref={canvasRef} className="hidden" />
      <div className="mt-2 text-xs text-white/60">
        Brightness avg: {brightness ?? "…"}
      </div>
      <div className="mt-4 text-center text-sm text-white/70">
        Is the live image clear, in-focus, and showing the real environment?
      </div>
      <div className="mt-4 flex gap-3">
        <button
          onClick={() => confirm(true)}
          className="rounded border border-accent/40 bg-accent/20 px-4 py-2 text-sm text-accent"
        >
          Image looks good
        </button>
        <button
          onClick={() => confirm(false)}
          className="rounded border border-bad/40 px-4 py-2 text-sm text-bad"
        >
          Image is broken
        </button>
      </div>
    </div>
  );
}
