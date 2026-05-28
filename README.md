# devicehealth

A 60-second client-side hardware diagnostic for second-hand laptops and phones. The seller runs the test suite on the device itself; the app mints a tamper-evident Health Certificate with a QR code the buyer scans to verify.

## What it measures

| Domain | Method | Output |
| --- | --- | --- |
| CPU | FNV-1a hot loop, ops/sec across a 4s window | `mopsPerSec`, `logicalCores` |
| Memory | 32 MB typed-array stream copy | `gbPerSec`, `copies` |
| GPU | Heavy WebGL fragment shader at 512² | `fps`, `renderer`, `vendor` |
| Battery | Battery Status API | `levelPct`, `charging`, drain rate |
| Display | Cycle solid R/G/B/W/K colors | Dead-pixel inspection |
| Touch | Four-corner tap test | Per-corner latency |
| Mic | `getUserMedia` + Analyser RMS/peak | Live signal level |
| Speaker | 220/440/880/1760 Hz tone sweep | Seller confirmation |
| Camera | `getUserMedia` + brightness sample | Seller confirmation |
| Motion | DeviceMotion accelerometer sniff | Sample count, gravity magnitude |
| Network | Network Information API | Effective type, downlink |

## How verification works

The certificate payload is `{ device, results, issuedAt }`. We compute `SHA-256` over it and bundle that hash alongside. The buyer's verify page decodes the QR payload and recomputes the hash; if any field was edited in transit, the hash breaks. There is no server, no database, and nothing is uploaded.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000 on the device you want to test.

## Deploy

This is a static-friendly Next.js 14 app — drop it on Vercel, Netlify, or any static host. There is no API surface.

## Project layout

```
app/
  page.tsx              landing
  diagnostic/page.tsx   60-second runner
  certificate/page.tsx  generated cert + QR
  verify/page.tsx       buyer's view
lib/
  tests/*.ts            individual diagnostic algorithms
  device.ts             fingerprint capture + SHA-256
  encode.ts             base64url payload codec
  grade.ts              weighted aggregate
  types.ts
components/
  Interactive*.tsx      display/touch/speaker/camera UIs
```
