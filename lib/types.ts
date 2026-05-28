export type TestStatus = "pending" | "running" | "pass" | "warn" | "fail" | "skipped";

export type TestId =
  | "device"
  | "cpu"
  | "memory"
  | "gpu"
  | "battery"
  | "display"
  | "touch"
  | "microphone"
  | "speaker"
  | "camera"
  | "motion"
  | "network";

export interface TestResult {
  id: TestId;
  label: string;
  status: TestStatus;
  score: number; // 0-100
  metrics: Record<string, string | number | boolean>;
  notes?: string;
  durationMs: number;
}

export interface DeviceFingerprint {
  ua: string;
  platform: string;
  cores: number;
  memoryGB: number | null;
  screen: { w: number; h: number; dpr: number };
  language: string;
  timezone: string;
  touch: boolean;
}

export interface Certificate {
  version: 1;
  issuedAt: number;
  device: DeviceFingerprint;
  results: TestResult[];
  overallScore: number;
  overallGrade: "A" | "B" | "C" | "D" | "F";
  hash: string;
}
