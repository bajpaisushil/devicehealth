import type { DeviceFingerprint } from "./types";

export function captureFingerprint(): DeviceFingerprint {
  const nav = navigator as Navigator & { deviceMemory?: number };
  return {
    // Trim UA — the long Chrome/Safari brand strings bloat the QR payload and
    // we only need the device-identifying part.
    ua: navigator.userAgent.slice(0, 140),
    platform: navigator.platform || "unknown",
    cores: navigator.hardwareConcurrency || 0,
    memoryGB: typeof nav.deviceMemory === "number" ? nav.deviceMemory : null,
    screen: {
      w: window.screen.width,
      h: window.screen.height,
      dpr: window.devicePixelRatio || 1,
    },
    language: navigator.language,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    touch: matchMedia("(pointer: coarse)").matches || "ontouchstart" in window,
  };
}

export async function sha256(input: string): Promise<string> {
  const buf = new TextEncoder().encode(input);
  const hash = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
