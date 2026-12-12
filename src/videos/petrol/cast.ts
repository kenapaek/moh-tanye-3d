// Buoyant 2D bean-head characters & FX staging for Episode 2: "Kenapa Petrol RON95 Murah?"
import {
  Pen,
  bodyFront,
  FARMER_BATIK,
  MIDDLEMAN,
  INSPECTOR,
  CUSTOMS,
  VILLAGER,
  fxBurst,
  fxContact,
  fxRedX,
  fxTulenCheck,
  fxQuestion,
  Outfit,
  FrontOpts,
} from "../tani/toon";
import { Place, FxPlace, CamInfo, Stage } from "../tani/cast";
import {
  SHOTS,
  ZONES,
  KOPI_STAMP_T,
  LEAK_X_T,
  MYKAD_TAP_T,
  SAVE_SEAL_T,
  clamp01,
} from "./story";

const BEAT_HZ = 114 / 60;
const q = (v: number, n = 120) => Math.round(v * n) / n;

const beatEnv = (t: number, phase = 0) => {
  const u = (t * BEAT_HZ + phase) % 1;
  return Math.sin(Math.PI * u) ** 1.3;
};

const withBounce = (p: Place, t: number, active = true, phase = 0, hopAmp = 0.045, rollAmp = 0.025, sqAmp = 0.025): Place => {
  if (!active) return p;
  const s = p.scale ?? 1;
  const e = beatEnv(t, phase);
  const w = Math.sin(t * Math.PI * BEAT_HZ + phase * Math.PI * 2);
  return {
    ...p,
    y: p.y + e * hopAmp * s,
    roll: (p.roll ?? 0) + w * rollAmp * (0.4 + 0.6 * e),
    sx: (p.sx ?? s) * (1 - e * sqAmp * 0.65),
    sy: (p.sy ?? s) * (1 + e * sqAmp),
  };
};

const lidAt = (t: number, i: number) => {
  const u = (t * 0.43 + i * 0.37) % 3.4;
  return u < 0.14;
};

const blob = (out: Stage, x: number, y: number, z: number, scale = 1, alpha = 1) => {
  out.fx.push({
    key: `blob|${q(alpha, 10)}`,
    cw: 128,
    ch: 128,
    draw: (p) => fxContact(p, `rgba(28,22,40,${0.42 * alpha})`),
    x,
    y: y + 0.02,
    z,
    w: 0.9 * scale,
    h: 0.55 * scale,
    flat: true,
    soft: true,
  });
};

const driverOutfit: Outfit = { ...FARMER_BATIK, hat: "cap" };
const hostOutfit: Outfit = { ...INSPECTOR, hat: "slick", jacket: "#0d9488", vest: "#fef08a", pants: "#1e293b" };
const attendantOutfit: Outfit = { ...CUSTOMS, hat: "cap", jacket: "#0284c7", vest: "#fde047", pants: "#1e293b" };
const smugOutfit: Outfit = { ...MIDDLEMAN, hat: "tophat" };

const makeChar = (
  key: string,
  outfit: Outfit,
  x: number,
  y: number,
  z: number,
  opts: FrontOpts,
  scale = 1
): Place => ({
  key: `${key}_${opts.expr ?? "n"}_${opts.facing ?? 0}_${opts.wave ? q(opts.wave, 12) : 0}_${opts.blink ? 1 : 0}_${opts.prop ?? ""}`,
  draw: (p: Pen) => bodyFront(p, outfit, opts),
  x,
  y,
  z,
  scale,
});

export const stagePetrol = (id: number, t: number, _cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];

  switch (s.scene) {
    case "hook": {
      const z = ZONES.pump[2];
      // Driver filling petrol at Malaysian pump
      out.places.push(
        withBounce(
          makeChar("drv1", driverOutfit, -0.55, 0, z + 0.3, { expr: "grin", blink: lidAt(t, 1), facing: 1 }),
          t,
          true,
          0
        )
      );
      blob(out, -0.55, 0, z + 0.3);

      out.places.push(
        withBounce(
          makeChar("att1", attendantOutfit, 1.15, 0, z + 0.1, { expr: "smile", blink: lidAt(t, 2), facing: -1, wave: q(Math.sin(t * 5), 20) }),
          t,
          true,
          0.4
        )
      );
      blob(out, 1.15, 0, z + 0.1);
      break;
    }

    case "rig_qa": {
      const z = ZONES.rig[2];
      // Host standing on coastal quay pointing out to offshore oil rig
      out.places.push(
        withBounce(
          makeChar("host2", hostOutfit, -0.85, 0, z + 3.8, { expr: "shock", blink: lidAt(t, 3), facing: 1 }),
          t,
          true,
          0
        )
      );
      blob(out, -0.85, 0, z + 3.8);

      out.places.push(
        withBounce(
          makeChar("drv2", driverOutfit, 0.95, 0, z + 3.9, { expr: "nervous", blink: lidAt(t, 4), facing: -1 }),
          t,
          true,
          0.5
        )
      );
      blob(out, 0.95, 0, z + 3.9);

      out.fx.push({
        key: "rig_q",
        cw: 260,
        ch: 260,
        draw: (p) => fxQuestion(p),
        x: 0.95,
        y: 2.35,
        z: z + 3.9,
        w: 0.72,
        h: 0.72,
      });
      break;
    }

    case "tanker": {
      const z = ZONES.rig[2];
      out.places.push(
        withBounce(
          makeChar("host3", hostOutfit, -0.9, 0, z + 3.6, { expr: "neutral", blink: lidAt(t, 3), prop: "clipboard", facing: 1 }),
          t,
          true,
          0
        )
      );
      blob(out, -0.9, 0, z + 3.6);
      break;
    }

    case "apm": {
      const z = ZONES.apm[2];
      out.places.push(
        withBounce(
          makeChar("host4", hostOutfit, -1.2, 0, z + 0.4, { expr: "stern", blink: lidAt(t, 3), prop: "clipboard", facing: 1 }),
          t,
          true,
          0
        )
      );
      blob(out, -1.2, 0, z + 0.4);
      out.places.push(
        withBounce(
          makeChar("drv4", driverOutfit, 1.25, 0, z + 0.4, { expr: "shock", blink: lidAt(t, 1), facing: -1 }),
          t,
          true,
          0.35
        )
      );
      blob(out, 1.25, 0, z + 0.4);
      break;
    }

    case "kopitiam": {
      const z = ZONES.kopitiam[2];
      const stamped = t >= KOPI_STAMP_T;
      out.places.push(
        withBounce(
          makeChar("drv5", driverOutfit, -1.25, 0, z + 0.4, { expr: stamped ? "laugh" : "smile", blink: lidAt(t, 1), facing: 1 }),
          t,
          true,
          0
        )
      );
      blob(out, -1.25, 0, z + 0.4);
      out.places.push(
        withBounce(
          makeChar("host5", hostOutfit, 1.3, 0, z + 0.3, { expr: "grin", blink: lidAt(t, 3), facing: -1, wave: stamped ? q(Math.sin(t * 7), 20) : undefined }),
          t,
          true,
          0.4
        )
      );
      blob(out, 1.3, 0, z + 0.3);
      if (stamped) {
        const u = q((t * 1.2) % 1, 20);
        out.fx.push({
          key: `kopiburst_${u}`,
          cw: 450,
          ch: 450,
          draw: (p) => fxBurst(p, u, "#fde047"),
          x: 0.85,
          y: 1.9,
          z: z - 1.25,
          w: 1.5,
          h: 1.5,
        });
      }
      break;
    }

    case "vault": {
      const z = ZONES.vault[2];
      out.places.push(
        withBounce(
          makeChar("host6", hostOutfit, -1.25, 0, z + 1.0, { expr: "shock", blink: lidAt(t, 3), facing: 1 }),
          t,
          true,
          0
        )
      );
      blob(out, -1.25, 0, z + 1.0);
      out.places.push(
        withBounce(
          makeChar("v6", VILLAGER(1), 1.25, 0, z + 1.0, { expr: "grin", blink: lidAt(t, 5), facing: -1 }),
          t,
          true,
          0.5
        )
      );
      blob(out, 1.25, 0, z + 1.0);
      break;
    }

    case "leak": {
      const z = ZONES.border[2];
      const blocked = t >= LEAK_X_T;
      out.places.push(
        withBounce(
          makeChar("smug7", smugOutfit, -1.05, 0, z + 0.7, { expr: blocked ? "pained" : "smug", blink: lidAt(t, 6), facing: 1 }),
          t,
          !blocked,
          0
        )
      );
      blob(out, -1.05, 0, z + 0.7);
      if (blocked) {
        const u = clamp01((t - LEAK_X_T) / 0.45);
        out.fx.push({
          key: `leakx_${q(u, 20)}`,
          cw: 450,
          ch: 450,
          draw: (p) => fxRedX(p, q(u, 20)),
          x: 0,
          y: 2.35,
          z: z - 0.1,
          w: 1.45,
          h: 1.45,
        });
      }
      break;
    }

    case "budi": {
      const z = ZONES.budi[2];
      const tapped = t >= MYKAD_TAP_T;
      out.places.push(
        withBounce(
          makeChar("drv8", driverOutfit, 0.35, 0, z + 0.55, { expr: tapped ? "laugh" : "smile", blink: lidAt(t, 1), facing: -1, wave: tapped ? q(Math.sin(t * 7), 20) : undefined }),
          t,
          true,
          0
        )
      );
      blob(out, 0.35, 0, z + 0.55);
      if (tapped) {
        const u = clamp01((t - MYKAD_TAP_T) / 0.45);
        out.fx.push({
          key: `mykad_ok_${q(u, 20)}`,
          cw: 450,
          ch: 450,
          draw: (p) => fxTulenCheck(p, q(u, 20)),
          x: -0.95,
          y: 2.65,
          z: z - 0.3,
          w: 1.3,
          h: 1.3,
        });
      }
      break;
    }

    case "quota": {
      const z = ZONES.budi[2];
      out.places.push(
        withBounce(
          makeChar("drv9", driverOutfit, -0.5, 0, z + 0.6, { expr: "grin", blink: lidAt(t, 1), facing: 1 }),
          t,
          true,
          0
        )
      );
      blob(out, -0.5, 0, z + 0.6);
      out.places.push(
        withBounce(
          makeChar("v9", VILLAGER(2), -1.35, 0, z + 0.35, { expr: "smile", blink: lidAt(t, 7), facing: 1 }),
          t,
          true,
          0.45,
          0.038
        )
      );
      blob(out, -1.35, 0, z + 0.35);
      break;
    }

    case "savings": {
      const z = ZONES.highway[2];
      const sealed = t >= SAVE_SEAL_T;
      out.places.push(
        withBounce(
          makeChar("host10", hostOutfit, -1.1, 0, z + 0.4, { expr: "grin", blink: lidAt(t, 3), facing: 1 }),
          t,
          true,
          0
        )
      );
      blob(out, -1.1, 0, z + 0.4);
      out.places.push(
        withBounce(
          makeChar("v10", VILLAGER(0), 1.15, 0, z + 0.4, { expr: "laugh", blink: lidAt(t, 8), facing: -1 }),
          t,
          true,
          0.35
        )
      );
      blob(out, 1.15, 0, z + 0.4);
      if (sealed) {
        const u = q((t * 1.1) % 1, 20);
        out.fx.push({
          key: `saveburst_${u}`,
          cw: 480,
          ch: 480,
          draw: (p) => fxBurst(p, u, "#4ade80"),
          x: 0,
          y: 2.75,
          z: z - 0.95,
          w: 1.5,
          h: 1.5,
        });
      }
      break;
    }

    case "highway":
    case "outro": {
      const z = ZONES.highway[2];
      const wv = q(Math.sin(t * Math.PI * BEAT_HZ * 2), 30);
      out.places.push(
        withBounce(
          makeChar("host11", hostOutfit, -0.75, 0, z + 0.85, { expr: "laugh", blink: lidAt(t, 3), wave: wv, facing: 0 }),
          t,
          true,
          0,
          0.055
        )
      );
      blob(out, -0.75, 0, z + 0.85);
      out.places.push(
        withBounce(
          makeChar("drv11", driverOutfit, 0.75, 0, z + 0.85, { expr: "grin", blink: lidAt(t, 1), wave: -wv, facing: 0 }),
          t,
          true,
          0.4,
          0.05
        )
      );
      blob(out, 0.75, 0, z + 0.85);
      break;
    }
  }

  return out;
};
