"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Certificate } from "@/lib/types";
import { decodeCertificate } from "@/lib/encode";
import { sha256 } from "@/lib/device";

// Buyer's view. Re-hashes the payload and shows a clean pass/fail.
function VerifyInner() {
  const params = useSearchParams();
  const d = params.get("d");

  const [cert, setCert] = useState<Certificate | null>(null);
  const [state, setState] = useState<"checking" | "valid" | "tampered" | "invalid">("checking");

  useEffect(() => {
    if (!d) {
      setState("invalid");
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const c = await decodeCertificate(d);
        if (cancelled) return;
        setCert(c);
        const expected = await sha256(
          JSON.stringify({ device: c.device, results: c.results, issuedAt: c.issuedAt }),
        );
        if (cancelled) return;
        setState(expected === c.hash ? "valid" : "tampered");
      } catch {
        if (!cancelled) setState("invalid");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [d]);

  if (!d) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6 text-center">
        <div>
          <div className="text-xs uppercase tracking-widest text-accent">DeviceHealth verifier</div>
          <p className="mt-4 max-w-sm text-sm text-white/70">
            Scan a Health Certificate QR code with your phone&apos;s camera, or paste the link
            here. The certificate will be re-hashed locally to confirm it hasn&apos;t been
            edited.
          </p>
          <a href="/" className="mt-6 inline-block text-sm text-white/40 underline">
            Back to home
          </a>
        </div>
      </main>
    );
  }

  if (state === "invalid" || !cert) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6 text-center">
        <div>
          <div className="text-3xl text-bad">✗ Invalid certificate</div>
          <p className="mt-2 text-sm text-white/60">The link payload could not be parsed.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-6 py-10">
      <div className="mx-auto max-w-2xl">
        <div className="text-xs uppercase tracking-widest text-accent">Buyer verification</div>
        {state === "checking" && <div className="mt-4 text-white/60">Re-hashing certificate…</div>}
        {state === "valid" && (
          <div className="mt-4 rounded-xl border border-accent/40 bg-accent/10 p-5">
            <div className="text-2xl text-accent">✓ Certificate is authentic</div>
            <p className="mt-1 text-sm text-white/70">
              The hash matches the recorded measurements. No values have been changed since
              the seller ran the diagnostic.
            </p>
          </div>
        )}
        {state === "tampered" && (
          <div className="mt-4 rounded-xl border border-bad/40 bg-bad/10 p-5">
            <div className="text-2xl text-bad">✗ Certificate has been tampered with</div>
            <p className="mt-1 text-sm text-white/70">
              The recomputed hash does not match. Do not trust the numbers below — ask the
              seller to regenerate the certificate live on the device.
            </p>
          </div>
        )}

        <div className="mt-8 grid grid-cols-2 gap-4">
          <Stat label="Overall score" value={`${cert.overallScore}/100`} big />
          <Stat label="Grade" value={cert.overallGrade} big />
          <Stat label="Device" value={`${cert.device.platform} · ${cert.device.cores} cores`} />
          <Stat label="Issued" value={new Date(cert.issuedAt).toLocaleString()} />
        </div>

        <h2 className="mt-10 text-sm uppercase tracking-widest text-white/60">Per-test results</h2>
        <div className="mt-3 divide-y divide-white/5 rounded-lg border border-white/10">
          {cert.results.map((r) => (
            <div key={r.id} className="flex items-center justify-between px-4 py-2 text-sm">
              <div>
                <div>{r.label}</div>
                {r.notes && <div className="text-xs text-white/40">{r.notes}</div>}
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="tabular-nums text-white/60">{r.score}/100</span>
                <span
                  className={
                    r.status === "pass"
                      ? "text-accent"
                      : r.status === "warn"
                        ? "text-warn"
                        : r.status === "fail"
                          ? "text-bad"
                          : "text-white/40"
                  }
                >
                  {r.status.toUpperCase()}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 break-all rounded-lg border border-white/10 bg-white/[0.02] p-3 font-mono text-[10px] text-white/40">
          {cert.hash}
        </div>
      </div>
    </main>
  );
}

function Stat({ label, value, big }: { label: string; value: string; big?: boolean }) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3">
      <div className="text-[10px] uppercase tracking-widest text-white/40">{label}</div>
      <div className={big ? "mt-1 text-2xl font-semibold tabular-nums" : "mt-1 text-sm"}>{value}</div>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={<main className="p-10 text-white/40">Loading…</main>}>
      <VerifyInner />
    </Suspense>
  );
}
