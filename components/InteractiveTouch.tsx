"use client";

import { useRef, useState } from "react";
import type { TestResult } from "@/lib/types";

type Corner = "tl" | "tr" | "bl" | "br";
const ORDER: Corner[] = ["tl", "tr", "br", "bl"];

// User must tap each of the four corner targets. We record per-corner latency
// to flag unresponsive zones (broken digitizers).
export function InteractiveTouch({ onDone }: { onDone: (r: TestResult) => void }) {
  const [hit, setHit] = useState<Record<Corner, number | null>>({
    tl: null,
    tr: null,
    bl: null,
    br: null,
  });
  const start = useRef(performance.now());
  const stepStart = useRef(performance.now());
  const nextIdx = ORDER.findIndex((c) => hit[c] === null);
  const next = nextIdx === -1 ? null : ORDER[nextIdx];

  const handleHit = (c: Corner) => {
    if (c !== next) return;
    const now = performance.now();
    const newHit = { ...hit, [c]: now - stepStart.current };
    stepStart.current = now;
    setHit(newHit);
    if (ORDER.every((k) => newHit[k] !== null)) {
      const latencies = ORDER.map((k) => newHit[k]!);
      const maxLat = Math.max(...latencies);
      const status: TestResult["status"] = maxLat < 8000 ? "pass" : "warn";
      onDone({
        id: "touch",
        label: "Touchscreen (four corners)",
        status,
        score: status === "pass" ? 100 : 70,
        durationMs: Math.round(performance.now() - start.current),
        metrics: {
          tl_ms: Math.round(newHit.tl!),
          tr_ms: Math.round(newHit.tr!),
          br_ms: Math.round(newHit.br!),
          bl_ms: Math.round(newHit.bl!),
          maxLatencyMs: Math.round(maxLat),
        },
      });
    }
  };

  const pos = (c: Corner) => {
    const base = "absolute h-20 w-20 rounded-full flex items-center justify-center text-2xl";
    if (c === "tl") return `${base} top-4 left-4`;
    if (c === "tr") return `${base} top-4 right-4`;
    if (c === "bl") return `${base} bottom-4 left-4`;
    return `${base} bottom-4 right-4`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-ink">
      <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-sm text-white/80 px-6">
        <div className="text-xs uppercase tracking-widest text-accent">Touch test</div>
        <div className="mt-2">
          Tap the highlighted corner. We&apos;ll cycle through all four — top-left, top-right,
          bottom-right, bottom-left.
        </div>
        <div className="mt-4 text-xs text-white/50">
          {ORDER.map((c) => (
            <span key={c} className="mr-2">
              {c.toUpperCase()}: {hit[c] === null ? "—" : `${Math.round(hit[c]!)}ms`}
            </span>
          ))}
        </div>
      </div>

      {ORDER.map((c) => {
        const done = hit[c] !== null;
        const active = c === next;
        const color = done
          ? "bg-accent/30 border border-accent"
          : active
            ? "bg-accent text-ink animate-pulse"
            : "bg-white/5 border border-white/15 text-white/30";
        return (
          <button
            key={c}
            className={`${pos(c)} ${color}`}
            onPointerDown={() => handleHit(c)}
          >
            {done ? "✓" : "●"}
          </button>
        );
      })}
    </div>
  );
}
