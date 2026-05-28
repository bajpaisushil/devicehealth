"use client";

import { useEffect, useRef, useState } from "react";
import type { TestResult } from "@/lib/types";

const COLORS = ["#ff0000", "#00ff00", "#0000ff", "#ffffff", "#000000"];

// Cycles solid color fields fullscreen so the seller can scan for dead/stuck pixels.
// Auto-advances after 1.2s per color; user can tap to skip.
export function InteractiveDisplay({ onDone }: { onDone: (r: TestResult) => void }) {
  const [idx, setIdx] = useState(0);
  const [issueCount, setIssueCount] = useState(0);
  const start = useRef(performance.now());

  useEffect(() => {
    const t = setTimeout(() => advance(), 1200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx]);

  const advance = () => {
    if (idx < COLORS.length - 1) setIdx(idx + 1);
    else finish(false);
  };

  const finish = (reportedIssue: boolean) => {
    const finalIssues = issueCount + (reportedIssue ? 1 : 0);
    const score = Math.max(0, 100 - finalIssues * 25);
    const status: TestResult["status"] =
      finalIssues === 0 ? "pass" : finalIssues <= 1 ? "warn" : "fail";
    onDone({
      id: "display",
      label: "Display (dead pixels)",
      status,
      score,
      durationMs: Math.round(performance.now() - start.current),
      metrics: { colorsShown: COLORS.length, reportedIssues: finalIssues },
      notes: finalIssues > 0 ? `${finalIssues} color(s) reported with defects` : undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col"
      style={{ background: COLORS[idx] }}
      onClick={advance}
    >
      <div className="flex justify-between p-4 text-xs mix-blend-difference text-white">
        <span>Display test {idx + 1}/{COLORS.length}</span>
        <span>Tap to advance · look for dead/stuck pixels</span>
      </div>
      <div className="flex-1" />
      <div className="flex justify-center gap-3 p-4 mix-blend-difference">
        <button
          className="rounded border border-white/60 px-3 py-2 text-xs text-white"
          onClick={(e) => {
            e.stopPropagation();
            setIssueCount(issueCount + 1);
            advance();
          }}
        >
          Report defect on this color
        </button>
        <button
          className="rounded border border-white/60 px-3 py-2 text-xs text-white"
          onClick={(e) => {
            e.stopPropagation();
            finish(false);
          }}
        >
          Skip
        </button>
      </div>
    </div>
  );
}
