import Link from "next/link";

export default function Home() {
  return (
    <main className="grid-bg relative min-h-screen overflow-hidden">
      <div className="mx-auto flex max-w-3xl flex-col px-6 pb-24 pt-16">
        <div className="flex items-center gap-3 text-accent">
          <div className="relative h-2.5 w-2.5 rounded-full bg-accent pulse-ring text-accent" />
          <span className="text-xs uppercase tracking-[0.25em]">DeviceHealth</span>
        </div>

        <h1 className="mt-10 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
          A 60-second hardware diagnostic
          <br />
          <span className="text-accent">for the device you&apos;re holding.</span>
        </h1>

        <p className="mt-6 max-w-xl text-sm leading-relaxed text-white/70">
          Selling a used phone or laptop? Run DeviceHealth on the device itself. We stress the
          CPU, render heavy WebGL, sample the battery, check the touchscreen and screen, and
          probe the mic, speaker, and camera — then mint a signed Health Certificate with a
          QR code the buyer can scan. No cloud. No login. No way to fake the results.
        </p>

        <div className="mt-10 flex flex-wrap items-center gap-3">
          <Link
            href="/diagnostic"
            className="glow inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 font-semibold text-ink"
          >
            Start diagnostic →
          </Link>
          <Link
            href="/verify"
            className="rounded-full border border-white/15 px-5 py-3 text-sm text-white/80 hover:border-white/40"
          >
            I&apos;m the buyer — verify a certificate
          </Link>
        </div>

        <div className="mt-16 grid gap-4 sm:grid-cols-2">
          {[
            { k: "CPU", v: "FNV-1a hash loop, ops/sec measured over 4s" },
            { k: "GPU", v: "WebGL shader benchmark, sustained FPS" },
            { k: "Battery", v: "Battery Status API: level, charge state, drain rate" },
            { k: "Display", v: "Solid color cycle to surface dead/stuck pixels" },
            { k: "Touch", v: "Four-corner tap test with per-corner latency" },
            { k: "Mic / Speaker", v: "Live signal capture and tone sweep playback" },
            { k: "Camera", v: "Live preview + brightness sample" },
            { k: "Sensors", v: "Accelerometer signal, network metadata" },
          ].map((row) => (
            <div key={row.k} className="rounded-lg border border-white/10 bg-white/[0.02] p-4">
              <div className="text-xs uppercase tracking-widest text-accent">{row.k}</div>
              <div className="mt-1 text-sm text-white/70">{row.v}</div>
            </div>
          ))}
        </div>

        <div className="mt-16 rounded-lg border border-white/10 p-5 text-xs text-white/60">
          <strong className="text-white">Why this is unfakeable.</strong> The certificate is a
          hash over the exact measured values plus a device fingerprint. The buyer&apos;s phone
          recomputes the hash from the QR payload — if any number was tampered with, the hash
          breaks. Nothing leaves the device unless the seller chooses to share the QR.
        </div>
      </div>
    </main>
  );
}
