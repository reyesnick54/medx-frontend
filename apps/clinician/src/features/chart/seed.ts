/**
 * Synthetic patient IDs match S3M-Core: `synthetic-{sha256(seed)[:12]}` (see src/medical/fhir/synthetic.py).
 * Patient360 is keyed by seed; workflow routes use patient_id.
 */

const SYNTHETIC_PREFIX = 'synthetic-';

/** Demo default from GET /api/medx/patient360/demo?seed=42 */
export const DEMO_PATIENT_SEED = 42;

/** Legacy route alias used by shell e2e before synthetic IDs were wired. */
export const LEGACY_DEMO_PATIENT_ID = 'demo-patient';

export function syntheticPatientIdFromSeed(seed: number): string {
  // Sync SHA-256 for deterministic ID (matches Python hashlib.sha256(str(seed).encode()).hexdigest()[:12]).
  const hex = sha256Hex(String(seed));
  return `${SYNTHETIC_PREFIX}${hex.slice(0, 12)}`;
}

/** Resolve seed for a route patient id: numeric seed, or brute-force the synthetic hash (bounded). */
export function seedForPatientId(patientId: string, maxSeed = 20_000): number | null {
  const trimmed = patientId.trim();
  if (trimmed === LEGACY_DEMO_PATIENT_ID) return DEMO_PATIENT_SEED;
  if (/^\d+$/.test(trimmed)) return Number.parseInt(trimmed, 10);
  if (!trimmed.startsWith(SYNTHETIC_PREFIX)) return null;
  for (let seed = 0; seed <= maxSeed; seed += 1) {
    if (syntheticPatientIdFromSeed(seed) === trimmed) return seed;
  }
  return null;
}

function sha256Hex(message: string): string {
  // Minimal SHA-256 for patient id derivation (no extra dependency).
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be,
    0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa,
    0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85,
    0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3,
    0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f,
    0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const msg = new TextEncoder().encode(message);
  const l = msg.length;
  const withOne = new Uint8Array(((l + 9 + 63) >> 6) << 6);
  withOne.set(msg);
  withOne[l] = 0x80;
  const bitLen = l * 8;
  const view = new DataView(withOne.buffer);
  view.setUint32(withOne.length - 4, bitLen >>> 0);
  view.setUint32(withOne.length - 8, Math.floor(bitLen / 0x1_0000_0000));

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  for (let i = 0; i < withOne.length; i += 64) {
    const w = new Uint32Array(64);
    for (let j = 0; j < 16; j++) w[j] = view.getUint32(i + j * 4);
    for (let j = 16; j < 64; j++) {
      const wm15 = w[j - 15]!;
      const wm2 = w[j - 2]!;
      const s0 = rotr(wm15, 7) ^ rotr(wm15, 18) ^ (wm15 >>> 3);
      const s1 = rotr(wm2, 17) ^ rotr(wm2, 19) ^ (wm2 >>> 10);
      w[j] = (w[j - 16]! + s0 + w[j - 7]! + s1) >>> 0;
    }
    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;
    for (let j = 0; j < 64; j++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K[j]! + w[j]!) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + t1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) >>> 0;
    }
    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }
  return [h0, h1, h2, h3, h4, h5, h6, h7].map((x) => x.toString(16).padStart(8, '0')).join('');
}

function rotr(x: number, n: number): number {
  return (x >>> n) | (x << (32 - n));
}