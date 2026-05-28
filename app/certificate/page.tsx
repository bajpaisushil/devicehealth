"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import QRCode from "qrcode";
import type { Certificate } from "@/lib/types";
import { decodeCertificate } from "@/lib/encode";
import { sha256 } from "@/lib/device";

function gradeColor(g: Certificate["overallGrade"]) {
  if (g === "A") return "text-accent border-accent/60 bg-accent/10";
  if (g === "B") return "text-accent border-accent/40 bg-accent/5";
  if (g === "C") return "text-warn border-warn/40 bg-warn/5";
  return "text-bad border-bad/40 bg-bad/5";
}

function CertificateInner() {
  const params = useSearchParams();
  const d = params.get("d");

  const [cert, setCert] = useState<Certificate | null>(null);
  const [decodeError, setDecodeError] = useState(false);
  const [qrSvg, setQrSvg] = useState<string>("");
  const [verifyState, setVerifyState] = useState<"checking" | "valid" | "tampered">("checking");

  useEffect(() => {
    if (!d) {
      setDecodeError(true);
      return;
    }
    let cancelled = false;
    decodeCertificate(d)
      .then((c) => {
        if (cancelled) return;
        setCert(c);
      })
      .catch(() => {
        if (cancelled) return;
        setDecodeError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [d]);

  useEffect(() => {
    if (!cert || !d) return;
    const url = `${window.location.origin}/verify?d=${d}`;
    // EC level L gives the most capacity; the URL still survives normal phone-camera scans.
    QRCode.toString(url, {
      type: "svg",
      margin: 1,
      width: 280,
      errorCorrectionLevel: "L",
      color: { dark: "#fafafa", light: "#0a0a0a00" },
    })
      .then(setQrSvg)
      .catch(() => setQrSvg(""));

    sha256(JSON.stringify({ device: cert.device, results: cert.results, issuedAt: cert.issuedAt }))
      .then((expected) => setVerifyState(expected === cert.hash ? "valid" : "tampered"));
  }, [cert, d]);

  if (decodeError) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6 text-center">
        <div>
          <div className="text-bad">Invalid certificate payload</div>
          <a href="/" className="mt-4 inline-block text-sm text-white/60 underline">
            Back to home
          </a>
        </div>
      </main>
    );
  }

  if (!cert) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6 text-center text-white/40">
        Decoding certificate…
      </main>
    );
  }

  return (
    <main className="min-h-screen px-6 py-10">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs uppercase tracking-widest text-accent">Health certificate</div>
            <div className="mt-1 text-xs text-white/40">
              Issued {new Date(cert.issuedAt).toLocaleString()}
            </div>
          </div>
          <div
            className={`flex h-20 w-20 items-center justify-center rounded-2xl border text-4xl font-bold ${gradeColor(cert.overallGrade)}`}
          >
            {cert.overallGrade}
          </div>
        </div>

        <div className="mt-8 grid items-center gap-8 sm:grid-cols-[1fr,auto]">
          <div>
            <div className="text-5xl font-semibold tabular-nums">{cert.overallScore}</div>
            <div className="text-xs text-white/40">overall score / 100</div>
            <div className="mt-4 max-w-md text-sm text-white/70">
              {cert.device.platform} · {cert.device.cores}-core ·{" "}
              {cert.device.memoryGB ? `${cert.device.memoryGB} GB` : "memory unknown"} ·{" "}
              {cert.device.screen.w}×{cert.device.screen.h}
            </div>
            <div className="mt-3 text-xs">
              {verifyState === "checking" && <span className="text-white/40">verifying hash…</span>}
              {verifyState === "valid" && (
                <span className="text-accent">✓ hash verified — certificate is intact</span>
              )}
              {verifyState === "tampered" && (
                <span className="text-bad">✗ hash mismatch — certificate has been altered</span>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
            {qrSvg ? (
              <div className="flex flex-col items-center gap-2">
                <div
                  className="h-[220px] w-[220px]"
                  dangerouslySetInnerHTML={{ __html: qrSvg }}
                />
                <div className="text-xs text-white/50">Buyer scans this to verify →</div>
              </div>
            ) : (
              <div className="h-[220px] w-[220px] animate-pulse rounded bg-white/5" />
            )}
          </div>
        </div>

        <div className="mt-10">
          <h2 className="text-sm uppercase tracking-widest text-white/60">Test results</h2>
          <div className="mt-3 divide-y divide-white/5 rounded-lg border border-white/10">
            {cert.results.map((r) => (
              <div key={r.id} className="px-4 py-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm text-white/90">{r.label}</div>
                    {r.notes && <div className="mt-0.5 text-xs text-white/40">{r.notes}</div>}
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="tabular-nums text-sm text-white/70">{r.score}/100</div>
                    <Badge status={r.status} />
                  </div>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-white/50 sm:grid-cols-3">
                  {Object.entries(r.metrics).map(([k, v]) => (
                    <div key={k} className="truncate">
                      <span className="text-white/30">{k}:</span> {String(v)}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-8 break-all rounded-lg border border-white/10 bg-white/[0.02] p-3 font-mono text-[10px] text-white/40">
          <div className="text-white/60">SHA-256:</div>
          {cert.hash}
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <a
            href="/"
            className="rounded border border-white/15 px-4 py-2 text-sm text-white/80 hover:border-white/40"
          >
            Done
          </a>
          <button
            onClick={() => navigator.share?.({ title: "DeviceHealth certificate", url: window.location.href })}
            className="rounded border border-accent/40 bg-accent/10 px-4 py-2 text-sm text-accent"
          >
            Share certificate link
          </button>
        </div>
      </div>
    </main>
  );
}

function Badge({ status }: { status: Certificate["results"][number]["status"] }) {
  const map: Record<string, string> = {
    pass: "text-accent border-accent/40 bg-accent/10",
    warn: "text-warn border-warn/40 bg-warn/10",
    fail: "text-bad border-bad/40 bg-bad/10",
    skipped: "text-white/40 border-white/10 bg-white/[0.02]",
    running: "text-white/60 border-white/20",
    pending: "text-white/60 border-white/20",
  };
  return (
    <span className={`rounded border px-2 py-0.5 text-[10px] uppercase tracking-wider ${map[status]}`}>
      {status}
    </span>
  );
}

export default function CertificatePage() {
  return (
    <Suspense fallback={<main className="p-10 text-white/40">Loading…</main>}>
      <CertificateInner />
    </Suspense>
  );
}
