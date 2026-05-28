import type { Certificate } from "./types";

function bytesToB64Url(b: Uint8Array): string {
  let s = "";
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64UrlToBytes(s: string): Uint8Array {
  const pad = s.length % 4 === 0 ? "" : "=".repeat(4 - (s.length % 4));
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + pad;
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function deflate(s: string): Promise<Uint8Array> {
  const input = new TextEncoder().encode(s);
  const cs = new CompressionStream("deflate-raw");
  const stream = new Response(input).body!.pipeThrough(cs);
  const buf = await new Response(stream).arrayBuffer();
  return new Uint8Array(buf);
}

async function inflate(b: Uint8Array): Promise<string> {
  const ds = new DecompressionStream("deflate-raw");
  // Wrap Uint8Array into a Blob-backed ReadableStream so older runtimes accept it.
  const stream = new Response(b).body!.pipeThrough(ds);
  return await new Response(stream).text();
}

// Compress + base64url. A typical certificate (~3-4 KB JSON) ends up around
// 700-900 bytes, which fits cleanly in a QR code at EC level L.
export async function encodeCertificate(c: Certificate): Promise<string> {
  return bytesToB64Url(await deflate(JSON.stringify(c)));
}

export async function decodeCertificate(s: string): Promise<Certificate> {
  return JSON.parse(await inflate(b64UrlToBytes(s)));
}
