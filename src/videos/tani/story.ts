// Timeline of the "Durian & Sawit" 3D cartoon short (73.0 s = 2190 frames @ 30 fps).
// Includes Raub orchard hook scene + unhurried casual Malay slang voiceover (audio/vo.wav, 71.79 s).
export const FPS = 30;
export const TOTAL = 2190; // 73.00 s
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
  | "hook"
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
  // 0.00 - 6.40 s: Raub durian stall hook
  { id: 1, a: 0, b: 192, light: "day", scene: "hook", sunAz: 65, sunEl: 45 },
  // 6.40 - 13.40 s: Supply chain cutaway
  { id: 2, a: 192, b: 402, light: "day", scene: "tunnel", sunAz: 55, sunEl: 42 },
  // 13.40 - 16.70 s: Orchard Q&A
  { id: 3, a: 402, b: 501, light: "day", scene: "orchard_qa", sunAz: 75, sunEl: 48 },
  // 16.70 - 27.00 s: Tree ID + QR Blockchain
  { id: 4, a: 501, b: 810, light: "day", scene: "qr_tree", sunAz: 72, sunEl: 46 },
  // 27.00 - 32.55 s: Immutable Lock
  { id: 5, a: 810, b: 977, light: "day", scene: "vault", sunAz: 65, sunEl: 44 },
  // 32.55 - 36.25 s: Palm Oil Pivot
  { id: 6, a: 977, b: 1088, light: "day", scene: "palm", sunAz: 80, sunEl: 48 },
  // 36.25 - 42.55 s: EUDR Gate
  { id: 7, a: 1088, b: 1277, light: "day", scene: "eudr", sunAz: 70, sunEl: 45 },
  // 42.55 - 48.00 s: Orbital Satellite
  { id: 8, a: 1277, b: 1440, light: "golden", scene: "satellite", sunAz: 15, sunEl: 10 },
  // 48.00 - 54.25 s: GeoSawit & e-MSPO
  { id: 9, a: 1440, b: 1628, light: "golden", scene: "geosawit", sunAz: -25, sunEl: 14 },
  // 54.25 - 57.95 s: Certified
  { id: 10, a: 1628, b: 1739, light: "golden", scene: "cert", sunAz: -20, sunEl: 12 },
  // 57.95 - 63.55 s: Port X-Ray
  { id: 11, a: 1739, b: 1907, light: "day", scene: "xray", sunAz: 70, sunEl: 46 },
  // 63.55 - 73.00 s: Export Payoff
  { id: 12, a: 1907, b: TOTAL, light: "day", scene: "port", sunAz: 85, sunEl: 48 },
];

export const XFADE: Record<number, number> = {
  2: 6,
  3: 6,
  5: 6,
  6: 6,
  8: 10,
  9: 6,
  10: 6,
  11: 8,
  12: 8,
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
export const QR_SCAN_T = 22.0; // QR beam lock
export const VAULT_LOCK_T = 28.6; // padlock snap
export const EUDR_SLAM_T = 39.8; // EUDR gate slam
export const ALERT_PING_T = 50.2; // GeoSawit beacon
export const XRAY_STAMP_T = 60.5; // 100% TULEN stamp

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
  // Shot 1: Raub Durian Shed Hook (x=0)
  1: [
    { f: 0, s: (f) => dolly([ZONES.hook - 1.8, 2.2, 9.6], [ZONES.hook + 0.2, 1.5, 0], pushK(f, 0, 0.0022), { fov: 40 }) },
    { f: 96, dur: 26, s: (f) => dolly([ZONES.hook + 0.5, 1.9, 8.4], [ZONES.hook + 0.2, 1.45, 0], pushK(f, 96, 0.0024), { fov: 39, roll: 0.02 }) },
  ],
  // Shot 2: Cutaway soil & middleman swap (x=80)
  2: [
    { f: 186, s: (f) => dolly([80 + 1.2, 2.2, 10.5], [80, 1.2, 0], pushK(f, 186, 0.0022), { fov: 40 }) },
    { f: 295, dur: 26, s: (f) => dolly([80 - 2.2, 1.6, 7.2], [80 + 0.5, 1.2, 0], pushK(f, 295, 0.0026), { fov: 38, roll: -0.025 }) },
  ],
  // Shot 3: Orchard Q&A (x=160)
  3: [
    { f: 396, s: (f) => dolly([160 - 2.8, 2.0, 8.8], [160, 1.6, 0], pushK(f, 396, 0.0024), { fov: 40 }) },
    { f: 445, dur: 22, s: (f) => dolly([160 + 0.3, 1.85, 8.4], [160 + 0.05, 1.5, 0], pushK(f, 445, 0.0022), { fov: 40, roll: 0.025 }) },
  ],
  // Shot 4: QR Tree & Floating Blockchain Cubes (x=163.5)
  4: [
    { f: 501, s: (f) => dolly([163.5 - 1.5, 1.8, 6.2], [163.5, 1.7, 0], pushK(f, 501, 0.002), { fov: 38 }) },
    { f: 615, cut: true, s: (f) => dolly([163.5 + 0.2, 1.9, 8.2], [163.5 - 0.35, 1.7, 0], pushK(f, 615, 0.0022, 0.005, 25), { fov: 40, roll: -0.03 }) },
    { f: 710, dur: 28, s: (f) => dolly([163.5 - 0.2, 3.0, 8.6], [163.5 - 0.3, 2.7, 0], pushK(f, 710, 0.002), { fov: 42, roll: 0.02 }) },
  ],
  // Shot 5: Blockchain Vault Lock (x=240)
  5: [
    { f: 804, s: (f) => dolly([240 + 2.4, 2.2, 9.2], [240 + 0.4, 1.6, 0], pushK(f, 804, 0.0024), { fov: 38 }) },
    { f: 855, dur: 20, s: (f) => dolly([240 + 0.3, 1.9, 9.2], [240 + 0.65, 1.5, 0], pushK(f, 855, 0.003, 0.007, 22), { fov: 39, roll: 0.04 }) },
  ],
  // Shot 6: Oil Palm Plantation (x=320)
  6: [
    { f: 971, s: (f) => dolly([320 - 3.6, 2.6, 10.2], [320, 1.7, 0], pushK(f, 971, 0.0024), { fov: 42 }) },
    { f: 1025, dur: 24, s: (f) => dolly([320 + 1.2, 1.8, 6.8], [320, 1.5, 0], pushK(f, 1025, 0.0025), { fov: 38, roll: -0.025 }) },
  ],
  // Shot 7: EUDR Brick Wall & Customs Gate (x=345)
  7: [
    { f: 1088, s: (f) => dolly([345 - 3.2, 2.3, 11.2], [345, 2.0, 0], pushK(f, 1088, 0.0022), { fov: 40 }) },
    { f: 1185, cut: true, s: (f) => dolly([345 + 0.1, 2.2, 12.2], [345 - 0.05, 1.9, 0], pushK(f, 1185, 0.0024, 0.005, 25), { fov: 41, roll: 0.035 }) },
  ],
  // Shot 8: Orbital Satellite over Golden Plantation Hills (x=410)
  8: [
    { f: 1271, s: (f) => dolly([410 + 4.5, 9.5, 14.5], [410, 6.5, 0], pushK(f, 1271, 0.0018), { fov: 44 }) },
    { f: 1335, dur: 32, s: (f) => dolly([410 - 3.2, 8.2, 11.2], [410, 5.2, 0], pushK(f, 1335, 0.002), { fov: 42, roll: -0.03 }) },
    { f: 1390, dur: 26, s: (f) => dolly([410 + 1.2, 4.8, 12.8], [410, 3.0, 0], pushK(f, 1390, 0.0022), { fov: 40, roll: 0.02 }) },
  ],
  // Shot 9: GeoSawit & e-MSPO Alert Station (x=445)
  9: [
    { f: 1434, s: (f) => dolly([445 - 2.4, 2.0, 8.4], [445, 1.6, 0], pushK(f, 1434, 0.0024), { fov: 38 }) },
    { f: 1515, dur: 22, s: (f) => dolly([445 + 0.1, 1.9, 8.8], [445 + 0.05, 1.6, 0], pushK(f, 1515, 0.0024), { fov: 39, roll: 0.03 }) },
  ],
  // Shot 10: Smallholder Certified Pedestal (x=475)
  10: [
    { f: 1622, s: (f) => dolly([475 + 0.6, 1.9, 8.0], [475 - 0.2, 1.5, 0], pushK(f, 1622, 0.0025), { fov: 38 }) },
    { f: 1680, dur: 22, s: (f) => dolly([475 - 0.4, 1.8, 7.2], [475 - 0.2, 1.5, 0], pushK(f, 1680, 0.0025), { fov: 38, roll: -0.025 }) },
  ],
  // Shot 11: Port X-Ray Inspection Hall (x=530)
  11: [
    { f: 1733, s: (f) => dolly([530 - 3.0, 2.2, 9.2], [530, 1.7, 0], pushK(f, 1733, 0.0024), { fov: 40 }) },
    { f: 1810, cut: true, s: (f) => dolly([530 + 0.4, 2.0, 9.6], [530 + 0.3, 1.6, 0], pushK(f, 1810, 0.0024, 0.005, 25), { fov: 40, roll: 0.035 }) },
  ],
  // Shot 12: Sunny Port Boardwalk Export Payoff + Crane Out (x=575)
  12: [
    { f: 1901, s: (f) => dolly([575 - 1.0, 2.7, 11.8], [575, 1.6, -1.5], pushK(f, 1901, 0.002), { fov: 42 }) },
    { f: 1980, dur: 28, s: (f) => dolly([575 + 0.6, 2.9, 11.4], [575 + 0.3, 1.6, -2.0], pushK(f, 1980, 0.002), { fov: 42, roll: -0.02 }) },
    {
      f: 2050,
      cut: true,
      s: (f) => {
        const s = glide((f - 2050) / 140);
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
  { f: 0, cInf: 9 },
  { f: 192, cInf: 8 },
  { f: 402, cInf: 10 },
  { f: 501, cInf: 13 },
  { f: 810, cInf: 12 },
  { f: 977, cInf: 7 },
  { f: 1088, cInf: 9 },
  { f: 1277, cInf: 4 },
  { f: 1440, cInf: 10 },
  { f: 1628, cInf: 12 },
  { f: 1739, cInf: 10 },
  { f: 1907, cInf: 6 },
  { f: 2050, dur: 60, cInf: 0 },
];

export const dofAt = (f: number) => {
  let i = 0;
  while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i];
  const p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
