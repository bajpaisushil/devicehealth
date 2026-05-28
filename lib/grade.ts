import type { Certificate, TestResult } from "./types";

// Weighted aggregate. Skipped tests don't count against the overall.
const WEIGHTS: Record<TestResult["id"], number> = {
  device: 0,
  cpu: 20,
  memory: 10,
  gpu: 15,
  battery: 15,
  display: 10,
  touch: 10,
  microphone: 5,
  speaker: 5,
  camera: 5,
  motion: 2,
  network: 3,
};

export function aggregate(results: TestResult[]): Pick<Certificate, "overallScore" | "overallGrade"> {
  let weightSum = 0;
  let scoreSum = 0;
  for (const r of results) {
    if (r.status === "skipped") continue;
    const w = WEIGHTS[r.id] ?? 0;
    weightSum += w;
    scoreSum += (r.score / 100) * w;
  }
  const overallScore = weightSum > 0 ? Math.round((scoreSum / weightSum) * 100) : 0;
  const overallGrade: Certificate["overallGrade"] =
    overallScore >= 90 ? "A" : overallScore >= 75 ? "B" : overallScore >= 60 ? "C" : overallScore >= 40 ? "D" : "F";
  return { overallScore, overallGrade };
}
