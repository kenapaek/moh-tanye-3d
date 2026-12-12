// Timeline for Episode 2: "Kenapa Petrol RON95 Malaysia Antara Termurah Di Dunia?" (115.0 s = 3450 frames @ 30 fps)
export const FPS = 30;
export const TOTAL = 3450; // 115.00 s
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

export type Light = "day" | "golden";
export type SceneKind =
  | "hook"
  | "rig_qa"
  | "tanker"
  | "apm"
  | "kopitiam"
  | "vault"
  | "leak"
  | "budi"
  | "quota"
  | "savings"
  | "highway"
  | "outro";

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
  // 0.00 - 9.45 s: Petrol station hook + Malaysia vs Thailand/Singapore prices
  { id: 1, a: 0, b: 284, light: "day", scene: "hook", sunAz: 65, sunEl: 46 },
  // 9.45 - 17.00 s: Offshore rig Q&A ("Sebab kita ada pelantar minyak ke?")
  { id: 2, a: 284, b: 510, light: "day", scene: "rig_qa", sunAz: 72, sunEl: 48 },
  // 17.00 - 27.70 s: Export Tapis vs Import crude on real ocean water
  { id: 3, a: 510, b: 831, light: "day", scene: "tanker", sunAz: 55, sunEl: 44 },
  // 27.70 - 39.20 s: APM Automatic Pricing Mechanism dial (~RM3.80 - RM4.50)
  { id: 4, a: 831, b: 1176, light: "day", scene: "apm", sunAz: 70, sunEl: 45 },
  // 39.20 - 50.00 s: Kopitiam analogy (RM4.00 kopi -> pay RM1.99, govt pays rest)
  { id: 5, a: 1176, b: 1500, light: "day", scene: "kopitiam", sunAz: 68, sunEl: 46 },
  // 50.00 - 61.40 s: RM40 Bilion annual subsidy vault
  { id: 6, a: 1500, b: 1842, light: "day", scene: "vault", sunAz: 60, sunEl: 44 },
  // 61.40 - 72.05 s: Blanket subsidy leak (foreign cars & border smuggling)
  { id: 7, a: 1842, b: 2162, light: "day", scene: "leak", sunAz: 75, sunEl: 45 },
  // 72.05 - 84.55 s: BUDI95 & MyKad tap at pump
  { id: 8, a: 2162, b: 2537, light: "day", scene: "budi", sunAz: 70, sunEl: 48 },
  // 84.55 - 93.05 s: 300 Liter/bulan quota gauge
  { id: 9, a: 2537, b: 2792, light: "day", scene: "quota", sunAz: 65, sunEl: 46 },
  // 93.05 - 102.85 s: Sealed pipeline & RM2.5B-RM4B savings to rakyat
  { id: 10, a: 2792, b: 3086, light: "golden", scene: "savings", sunAz: -22, sunEl: 15 },
  // 102.85 - 111.50 s: Golden-hour highway & station payoff
  { id: 11, a: 3086, b: 3345, light: "golden", scene: "highway", sunAz: -18, sunEl: 12 },
  // 111.50 - 115.00 s: Closing wave & MOH TANYE sky frame
  { id: 12, a: 3345, b: TOTAL, light: "golden", scene: "outro", sunAz: -15, sunEl: 14 },
];

export const XFADE: Record<number, number> = {
  2: 8,
  3: 6,
  4: 8,
  5: 8,
  6: 8,
  7: 8,
  8: 8,
  9: 6,
  10: 10,
  11: 6,
  12: 6,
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

// Key impact timestamps (seconds)
export const KOPI_STAMP_T = 46.2;
export const LEAK_X_T = 66.2;
export const MYKAD_TAP_T = 79.5;
export const SAVE_SEAL_T = 95.5;

const KICKS: [number, number][] = [
  [KOPI_STAMP_T, 1.1],
  [LEAK_X_T, 1.2],
  [MYKAD_TAP_T, 0.9],
  [SAVE_SEAL_T, 1.0],
];

export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};

// Zone origins along -Z
export const ZONES = {
  pump: [0, 0, 0] as V3,
  rig: [0, 0, -58] as V3,
  apm: [0, 0, -118] as V3,
  kopitiam: [0, 0, -176] as V3,
  vault: [0, 0, -234] as V3,
  border: [0, 0, -292] as V3,
  budi: [0, 0, -350] as V3,
  highway: [0, 0, -408] as V3,
};

export type CamPose = { pos: V3; look: V3; fov: number };
const lerp3 = (a: V3, b: V3, u: number): V3 => [
  a[0] + (b[0] - a[0]) * u,
  a[1] + (b[1] - a[1]) * u,
  a[2] + (b[2] - a[2]) * u,
];

export const camAt = (id: number, f: number): CamPose => {
  const s = SHOTS[id - 1];
  const u = clamp01((f - s.a) / Math.max(1, s.b - s.a));
  const g = glide(u);
  const t = f / FPS;

  let pose: CamPose;
  switch (id) {
    case 1: {
      // Petrol station forecourt -> pull back to reveal Malaysia vs Thailand/SG comparison board
      const z = ZONES.pump[2];
      pose = {
        pos: lerp3([0.4, 2.0, z + 7.2], [-0.4, 2.5, z + 9.2], g),
        look: lerp3([0, 1.45, z + 0.2], [0, 1.85, z - 0.5], g),
        fov: 40,
      };
      break;
    }
    case 2: {
      // Offshore oil rig & host question
      const z = ZONES.rig[2];
      pose = {
        pos: lerp3([-1.2, 2.4, z + 8.8], [0.6, 2.2, z + 7.6], g),
        look: lerp3([0, 1.55, z + 0.8], [0, 1.6, z + 0.4], g),
        fov: 40,
      };
      break;
    }
    case 3: {
      // Export Tapis vs Import crude ships on real ocean water
      const z = ZONES.rig[2];
      pose = {
        pos: lerp3([1.4, 3.8, z + 11.4], [-1.3, 3.4, z + 10.8], g),
        look: lerp3([0, 1.4, z - 3.5], [0, 1.4, z - 3.2], g),
        fov: 40,
      };
      break;
    }
    case 4: {
      // APM Automatic Pricing Mechanism dial
      const z = ZONES.apm[2];
      pose = {
        pos: lerp3([-0.8, 2.3, z + 8.4], [0.5, 2.1, z + 7.4], g),
        look: lerp3([0, 1.85, z], [0, 1.95, z], g),
        fov: 39,
      };
      break;
    }
    case 5: {
      // Kopitiam analogy: RM4.00 kopi -> pay RM1.99, govt stamps the rest
      const z = ZONES.kopitiam[2];
      pose = {
        pos: lerp3([0.5, 2.2, z + 8.6], [-0.3, 2.3, z + 8.1], g),
        look: lerp3([0, 1.55, z + 0.2], [0, 1.65, z + 0.1], g),
        fov: 40,
      };
      break;
    }
    case 6: {
      // RM40 Bilion treasury vault
      const z = ZONES.vault[2];
      pose = {
        pos: lerp3([-1.0, 2.4, z + 9.2], [0.8, 2.9, z + 8.6], g),
        look: lerp3([0, 1.9, z], [0, 2.0, z - 0.2], g),
        fov: 40,
      };
      break;
    }
    case 7: {
      // Blanket subsidy leak & border smuggling
      const z = ZONES.border[2];
      pose = {
        pos: lerp3([1.0, 2.4, z + 9.5], [-0.5, 2.2, z + 8.8], g),
        look: lerp3([0, 1.55, z + 0.3], [0, 1.5, z + 0.2], g),
        fov: 40,
      };
      break;
    }
    case 8: {
      // BUDI95 & MyKad tap at pump
      const z = ZONES.budi[2];
      pose = {
        pos: lerp3([-0.5, 2.2, z + 8.8], [0.1, 2.1, z + 8.0], g),
        look: lerp3([0, 1.55, z + 0.2], [0, 1.65, z + 0.2], g),
        fov: 39,
      };
      break;
    }
    case 9: {
      // 300 Liter/bulan quota gauge
      const z = ZONES.budi[2];
      pose = {
        pos: lerp3([0.6, 2.3, z + 9.2], [-0.3, 2.4, z + 8.8], g),
        look: lerp3([0.1, 1.8, z - 0.2], [0, 1.9, z - 0.2], g),
        fov: 40,
      };
      break;
    }
    case 10: {
      // Sealed pipeline & RM2.5B-RM4B savings to rakyat (schools, hospitals, buses)
      const z = ZONES.highway[2];
      pose = {
        pos: lerp3([-1.0, 2.6, z + 10.2], [0.6, 2.7, z + 9.6], g),
        look: lerp3([0, 1.7, z], [0, 1.7, z - 0.4], g),
        fov: 40,
      };
      break;
    }
    case 11: {
      // Golden-hour highway & station payoff
      const z = ZONES.highway[2];
      pose = {
        pos: lerp3([0.5, 2.4, z + 9.2], [-0.4, 2.5, z + 9.6], g),
        look: lerp3([0, 1.5, z + 0.5], [0, 1.6, z + 0.3], g),
        fov: 40,
      };
      break;
    }
    default: {
      // Outro: glide slightly upward into clean golden sky
      const z = ZONES.highway[2];
      pose = {
        pos: lerp3([-0.5, 2.3, z + 8.6], [0, 2.7, z + 9.4], g),
        look: lerp3([0, 1.6, z + 0.3], [0, 2.0, z + 0.2], g),
        fov: 40,
      };
      break;
    }
  }

  const k = kickAt(t);
  if (k !== 0) {
    pose.pos = [pose.pos[0] + k * 0.06, pose.pos[1] + Math.abs(k) * 0.04, pose.pos[2]];
    pose.look = [pose.look[0] + k * 0.03, pose.look[1], pose.look[2]];
  }
  return pose;
};

export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  const s = shotAt(f);
  if (s.id === 3 || s.id === 6 || s.id === 10) return { cInf: 0.42 };
  return { cInf: 0.52 };
};
