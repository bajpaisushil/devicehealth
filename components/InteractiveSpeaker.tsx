"use client";

import { useEffect, useRef, useState } from "react";
import type { TestResult } from "@/lib/types";

const TONES = [220, 440, 880, 1760]; // A3, A4, A5, A6 — sweep across the audible range

export function InteractiveSpeaker({ onDone }: { onDone: (r: TestResult) => void }) {
  const [step, setStep] = useState(0);
  const [played, setPlayed] = useState(0);
  const start = useRef(performance.now());
  const ctxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    return () => {
      ctxRef.current?.close().catch(() => undefined);
    };
  }, []);

  const playCurrent = async () => {
    const Ctor = window.AudioContext || (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!ctxRef.current) ctxRef.current = new Ctor!();
    const ctx = ctxRef.current!;
    if (ctx.state === "suspended") await ctx.resume();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.frequency.value = TONES[step];
    osc.type = "sine";
    g.gain.setValueAtTime(0, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.18, ctx.currentTime + 0.05);
    g.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.85);
    osc.connect(g).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.9);
    setPlayed((n) => n + 1);
  };

  const finish = (heardAll: boolean) => {
    const status: TestResult["status"] = heardAll ? "pass" : "fail";
    onDone({
      id: "speaker",
      label: "Speakers",
      status,
      score: heardAll ? 100 : 0,
      durationMs: Math.round(performance.now() - start.current),
      metrics: {
        tonesPlayed: played,
        heardAll,
        freqsHz: TONES.join("/"),
      },
      notes: heardAll ? undefined : "Seller reported one or more tones not audible",
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-ink p-6 text-center">
      <div className="text-xs uppercase tracking-widest text-accent">Speaker test</div>
      <div className="mt-4 text-lg">
        Play tone {step + 1} of {TONES.length}
      </div>
      <div className="mt-1 text-sm text-white/60">{TONES[step]} Hz</div>
      <button
        onClick={playCurrent}
        className="mt-6 rounded-full border border-accent bg-accent/20 px-6 py-3 text-accent"
      >
        ▶ Play tone
      </button>

      <div className="mt-8 flex gap-3">
        <button
          className="rounded border border-white/20 px-4 py-2 text-sm"
          onClick={() => {
            if (step < TONES.length - 1) setStep(step + 1);
            else finish(true);
          }}
        >
          I heard it
        </button>
        <button
          className="rounded border border-bad/40 px-4 py-2 text-sm text-bad"
          onClick={() => finish(false)}
        >
          Couldn&apos;t hear
        </button>
      </div>
      <div className="mt-6 text-xs text-white/40">
        Make sure the volume is up and the device isn&apos;t muted.
      </div>
    </div>
  );
}
