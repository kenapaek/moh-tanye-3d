// Timeline of the "Durian & Sawit" 3D cartoon short (68.5 s = 2055 frames @ 30 fps).
// Hook removed; timed to the casual Malay slang voiceover (audio/vo.wav, 67.76 s).
export const FPS = 30;
export const TOTAL = 2055; // 68.50 s
export const D0 = 0.0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => {
  const x = clamp01(u);
  return x * x * x * (x * (6 * x - 15) + 10);
};

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type SceneKind =
  | "tunnel"
  | "orchard_qa"
  | "qr_tree"
  | "vault"
  | "palm"
  | "eudr"
  | "satellite"
  | "geosawit"
  | "cert"
  | "xray"
  | "port";

export type ShotDef = {
  id: number;
  a: number;
  b: number;
  light: Light;
  scene: SceneKind;
  sunAz?: number;
  sunEl?: number;
};

export const SHOTS: ShotDef[] = [
  // 0.00 - 6.47 s: Supply chain cutaway
  { id: 1, a: 0, b: 194, light: "day", scene: "tunnel", sunAz: 55, sunEl: 42 },
  // 6.47 - 10.17 s: Q&A
  { id: 2, a: 194, b: 305, light: "day", scene: "orchard_qa", sunAz: 75, sunEl: 48 },
  // 10.17 - 20.87 s: Tree ID + QR Blockchain
  { id: 3, a: 305, b: 626, light: "day", scene: "qr_tree", sunAz: 72, sunEl: 46 },
  // 20.87 - 26.47 s: Immutable Lock
  { id: 4, a: 626, b: 794, light: "day", scene: "vault", sunAz: 65, sunEl: 44 },
  // 26.47 - 30.87 s: Palm Oil Pivot
  { id: 5, a: 794, b: 926, light: "day", scene: "palm", sunAz: 80, sunEl: 48 },
  // 30.87 - 37.57 s: EUDR Gate
  { id: 6, a: 926, b: 1127, light: "day", scene: "eudr", sunAz: 70, sunEl: 45 },
  // 37.57 - 43.87 s: Orbital Satellite
  { id: 7, a: 1127, b: 1316, light: "golden", scene: "satellite", sunAz: 15, sunEl: 10 },
  // 43.87 - 50.07 s: GeoSawit & e-MSPO
  { id: 8, a: 1316, b: 1502, light: "golden", scene: "geosawit", sunAz: -25, sunEl: 14 },
  // 50.07 - 54.80 s: Certified
  { id: 9, a: 1502, b: 1644, light: "golden", scene: "cert", sunAz: -20, sunEl: 12 },
  // 54.80 - 60.27 s: Port X-Ray
  { id: 10, a: 1644, b: 1808, light: "day", scene: "xray", sunAz: 70, sunEl: 46 },
  // 60.27 - 68.50 s: Export Payoff
  { id: 11, a: 1808, b: TOTAL, light: "day", scene: "port", sunAz: 85, sunEl: 48 },
];

export const XFADE: Record<number, number> = {
  2: 6,
  4: 6,
  5: 6,
  7: 10,
  8: 6,
  9: 6,
  10: 8,
  11: 8,
};

export const shotAt = (f: number) =>
  SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];

export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) {
      return [
        { id: s.id - 1, alpha: 1 },
        { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) },
      ];
    }
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- key impact timestamps (seconds) ----------------
export const QR_SCAN_T = 15.5; // QR beam lock
export const VAULT_LOCK_T = 22.4; // padlock snap
export const EUDR_SLAM_T = 34.8; // EUDR gate slam
export const ALERT_PING_T = 46.2; // GeoSawit beacon
export const XRAY_STAMP_T = 57.6; // 100% TULEN stamp

const KICKS: [number, number][] = [
  [QR_SCAN_T, 0.7],
  [VAULT_LOCK_T, 1.1],
  [EUDR_SLAM_T, 1.4],
  [XRAY_STAMP_T, 1.2],
];

export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};

// ---------------- camera system ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };

const mixCam = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3,
  look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k,
  roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixCam(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};

const pushK = (f: number, f0: number, rate: number, punch = 0, n = 30) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) {
    for (let i = 0; i < Math.min(x, n); i++) {
      s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
    }
  }
  return Math.exp(-s);
};

const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot => ({
  pos: [
    look[0] + (pos[0] - look[0]) * k,
    look[1] + (pos[1] - look[1]) * k,
    look[2] + (pos[2] - look[2]) * k,
  ],
  look,
  ...rest,
});

export const ZONES = {
  hook: 0,
  tunnel: 80,
  orchard: 160,
  vault: 240,
  palm: 320,
  eudr: 345,
  sat: 410,
  geo: 445,
  cert: 475,
  xray: 530,
  port: 575,
} as const;

const CAMS: Record<number, Key[]> = {
  // Shot 1: Cutaway soil & middleman swap (x=80)
  1: [
    { f: 0, s: (f) => dolly([80 + 1.2, 2.2, 10.5], [80, 1.2, 0], pushK(f, 0, 0.0022), { fov: 40 }) },
    { f: 95, dur: 26, s: (f) => dolly([80 - 2.2, 1.6, 7.2], [80 + 0.5, 1.2, 0], pushK(f, 95, 0.0028), { fov: 38, roll: -0.025 }) },
  ],
  // Shot 2: Orchard Q&A (x=160)
  2: [
    { f: 190, s: (f) => dolly([160 - 2.8, 2.0, 8.8], [160, 1.6, 0], pushK(f, 190, 0.0024), { fov: 40 }) },
    { f: 245, dur: 22, s: (f) => dolly([160 + 1.1, 1.75, 5.8], [160 + 0.4, 1.5, 0], pushK(f, 245, 0.0028), { fov: 38, roll: 0.025 }) },
  ],
  // Shot 3: QR Tree & Floating Blockchain Cubes (x=163.5)
  3: [
    { f: 305, s: (f) => dolly([163.5 - 1.5, 1.8, 6.2], [163.5, 1.7, 0], pushK(f, 305, 0.002), { fov: 38 }) },
    { f: 420, cut: true, s: (f) => dolly([163.5 + 0.4, 1.9, 7.4], [163.5 - 0.4, 1.7, 0], pushK(f, 420, 0.0025, 0.006, 25), { fov: 40, roll: -0.03 }) },
    { f: 520, dur: 28, s: (f) => dolly([163.5, 3.2, 7.6], [163.5, 3.4, 0], pushK(f, 520, 0.0022), { fov: 42, roll: 0.02 }) },
  ],
  // Shot 4: Blockchain Vault Lock (x=240)
  4: [
    { f: 620, s: (f) => dolly([240 + 2.4, 2.2, 9.2], [240 + 0.4, 1.6, 0], pushK(f, 620, 0.0024), { fov: 38 }) },
    { f: 670, dur: 20, s: (f) => dolly([240 + 0.3, 1.9, 9.2], [240 + 0.65, 1.5, 0], pushK(f, 670, 0.003, 0.007, 22), { fov: 39, roll: 0.04 }) },
  ],
  // Shot 5: Oil Palm Plantation (x=320)
  5: [
    { f: 788, s: (f) => dolly([320 - 3.6, 2.6, 10.2], [320, 1.7, 0], pushK(f, 788, 0.0024), { fov: 42 }) },
    { f: 850, dur: 24, s: (f) => dolly([320 + 1.2, 1.8, 6.8], [320, 1.5, 0], pushK(f, 850, 0.0025), { fov: 38, roll: -0.025 }) },
  ],
  // Shot 6: EUDR Brick Wall & Customs Gate (x=345)
  6: [
    { f: 926, s: (f) => dolly([345 - 3.2, 2.3, 11.2], [345, 2.0, 0], pushK(f, 926, 0.0022), { fov: 40 }) },
    { f: 1030, cut: true, s: (f) => dolly([345 + 0.2, 2.2, 12.5], [345 - 0.1, 1.9, 0], pushK(f, 1030, 0.0028, 0.006, 25), { fov: 41, roll: 0.035 }) },
  ],
  // Shot 7: Orbital Satellite over Golden Plantation Hills (x=410)
  7: [
    { f: 1120, s: (f) => dolly([410 + 4.5, 9.5, 14.5], [410, 6.5, 0], pushK(f, 1120, 0.0018), { fov: 44 }) },
    { f: 1200, dur: 32, s: (f) => dolly([410 - 3.2, 8.2, 11.2], [410, 5.2, 0], pushK(f, 1200, 0.002), { fov: 42, roll: -0.03 }) },
    { f: 1265, dur: 26, s: (f) => dolly([410 + 1.2, 4.8, 12.8], [410, 3.0, 0], pushK(f, 1265, 0.0022), { fov: 40, roll: 0.02 }) },
  ],
  // Shot 8: GeoSawit & e-MSPO Alert Station (x=445)
  8: [
    { f: 1310, s: (f) => dolly([445 - 2.4, 2.0, 8.4], [445, 1.6, 0], pushK(f, 1310, 0.0024), { fov: 38 }) },
    { f: 1390, dur: 22, s: (f) => dolly([445 + 0.2, 1.9, 7.6], [445 + 0.1, 1.6, 0], pushK(f, 1390, 0.0028), { fov: 38, roll: 0.03 }) },
  ],
  // Shot 9: Smallholder Certified Pedestal (x=475)
  9: [
    { f: 1496, s: (f) => dolly([475 + 0.6, 1.9, 8.0], [475 - 0.2, 1.5, 0], pushK(f, 1496, 0.0025), { fov: 38 }) },
    { f: 1565, dur: 22, s: (f) => dolly([475 - 0.4, 1.8, 7.2], [475 - 0.2, 1.5, 0], pushK(f, 1565, 0.0025), { fov: 38, roll: -0.025 }) },
  ],
  // Shot 10: Port X-Ray Inspection Hall (x=530)
  10: [
    { f: 1638, s: (f) => dolly([530 - 3.0, 2.2, 9.2], [530, 1.7, 0], pushK(f, 1638, 0.0024), { fov: 40 }) },
    { f: 1715, cut: true, s: (f) => dolly([530 + 0.6, 2.0, 8.2], [530 + 0.5, 1.6, 0], pushK(f, 1715, 0.003, 0.007, 25), { fov: 40, roll: 0.035 }) },
  ],
  // Shot 11: Sunny Port Boardwalk Export Payoff + Crane Out (x=575)
  11: [
    { f: 1802, s: (f) => dolly([575 - 2.2, 1.9, 8.8], [575, 1.6, 0], pushK(f, 1802, 0.0022), { fov: 40 }) },
    { f: 1880, dur: 28, s: (f) => dolly([575 + 0.8, 2.2, 10.2], [575 + 0.6, 1.5, 0], pushK(f, 1880, 0.002), { fov: 40, roll: -0.02 }) },
    {
      f: 1945,
      cut: true,
      s: (f) => {
        const s = glide((f - 1945) / 110);
        return {
          pos: [575 + 0.8 + 6.5 * s, 2.2 + 7.5 * s, 10.2 + 12.0 * s],
          look: [575 + 0.6, 1.5 + 1.8 * s, -2.0 * s],
          fov: 40 + 6 * s,
          roll: 0,
        };
      },
    },
  ],
};

export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f);
  const a = kickAt(f / FPS);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d);
  const h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return {
    ...c,
    look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m],
    roll: c.roll + a * 0.004,
  };
};

// ---------------- lens DOF ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 8 },
  { f: 194, cInf: 10 },
  { f: 305, cInf: 13 },
  { f: 626, cInf: 12 },
  { f: 794, cInf: 7 },
  { f: 926, cInf: 9 },
  { f: 1127, cInf: 4 },
  { f: 1316, cInf: 10 },
  { f: 1502, cInf: 12 },
  { f: 1644, cInf: 10 },
  { f: 1808, cInf: 6 },
  { f: 1945, dur: 60, cInf: 0 },
];

export const dofAt = (f: number) => {
  let i = 0;
  while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i];
  const p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
