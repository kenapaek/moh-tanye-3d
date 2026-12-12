// Expressive 2D bean-head characters with walking, leaning, head-tilts, and mid-shot acting for Episode 2
import {
  Pen,
  bodyFront,
  bodySide,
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
  Expr,
} from "../tani/toon";
import { Place, CamInfo, Stage } from "../tani/cast";
import {
  SHOTS,
  ZONES,
  KOPI_STAMP_T,
  LEAK_X_T,
  MYKAD_TAP_T,
  SAVE_SEAL_T,
  clamp01,
  smooth,
} from "./story";

const BEAT_HZ = 114 / 60;
const q = (v: number, n = 40) => Math.round(v * n) / n;

const beatEnv = (t: number, phase = 0) => {
  const u = (t * BEAT_HZ + phase) % 1;
  return Math.sin(Math.PI * u) ** 1.4;
};

// Subtle weight bounce (no excessive rubber-ball squash)
const withWeight = (p: Place, t: number, active = true, phase = 0, hopAmp = 0.016, rollAmp = 0.014, sqAmp = 0.01): Place => {
  if (!active) return p;
  const s = p.scale ?? 1;
  const e = beatEnv(t, phase);
  const w = Math.sin(t * Math.PI * BEAT_HZ + phase * Math.PI * 2);
  return {
    ...p,
    y: p.y + e * hopAmp * s,
    roll: (p.roll ?? 0) + w * rollAmp * (0.3 + 0.7 * e),
    sx: (p.sx ?? s) * (1 - e * sqAmp * 0.5),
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
  key: `${key}_${opts.expr ?? "n"}_${opts.mode ?? "s"}_${q(opts.phase ?? 0, 12)}_${opts.facing ?? 0}_${q(opts.tilt ?? 0, 12)}_${q(opts.headTilt ?? 0, 12)}_${q(opts.look ?? 0, 8)}_${opts.wave ? q(opts.wave, 12) : 0}_${opts.blink ? 1 : 0}_${opts.prop ?? ""}`,
  draw: (p: Pen) => bodyFront(p, outfit, opts),
  x,
  y,
  z,
  scale,
});

const makeSideWalk = (
  key: string,
  outfit: Outfit,
  x: number,
  y: number,
  z: number,
  phase: number,
  expr: Expr,
  mirror = false,
  blink = false,
  scale = 1
): Place => ({
  key: `${key}_side_${expr}_${q(phase, 14)}_${mirror ? 1 : 0}_${blink ? 1 : 0}`,
  draw: (p: Pen) => bodySide(p, outfit, { phase, expr, mode: "march", blink, stride: 1 }),
  x,
  y,
  z,
  mirror,
  scale,
});

export const stagePetrol = (id: number, t: number, _cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];

  switch (s.scene) {
    case "hook": {
      const z = ZONES.pump[2];
      // Driver reacts when Thailand/SG prices appear (t >= 4.5)
      const shocked = t >= 4.5;
      out.places.push(
        withWeight(
          makeChar("drv1", driverOutfit, -0.55, 0, z + 0.3, {
            expr: shocked ? "shock" : "grin",
            blink: lidAt(t, 1),
            facing: 1,
            tilt: shocked ? -0.10 : 0.04,
            headTilt: shocked ? -0.14 : Math.sin(t * 2) * 0.05,
            look: shocked ? 0.2 : -0.35,
          }),
          t,
          true,
          0
        )
      );
      blob(out, -0.55, 0, z + 0.3);

      // Attendant walks in from the right (0..2.2s), then faces driver and gestures
      const walkU = smooth(clamp01(t / 2.2));
      const ax = 1.85 - walkU * 0.75;
      if (walkU < 0.98) {
        out.places.push(makeSideWalk("att1w", attendantOutfit, ax, 0, z + 0.1, t * 2.2, "smile", true, lidAt(t, 2)));
      } else {
        out.places.push(
          withWeight(
            makeChar("att1", attendantOutfit, ax, 0, z + 0.1, {
              expr: shocked ? "nervous" : "smile",
              blink: lidAt(t, 2),
              facing: -1,
              headTilt: Math.sin(t * 2.5) * 0.08,
              wave: q(Math.sin(t * 4.5) * 0.7, 16),
            }),
            t,
            true,
            0.4
          )
        );
      }
      blob(out, ax, 0, z + 0.1);
      break;
    }

    case "rig_qa": {
      const z = ZONES.rig[2];
      const u = clamp01((t - 9.45) / 7.5);
      // Host leans forward pointing toward the rig, driver tilts head quizzically
      out.places.push(
        withWeight(
          makeChar("host2", hostOutfit, -0.85, 0, z + 3.8, {
            expr: u > 0.55 ? "stern" : "shock",
            blink: lidAt(t, 3),
            facing: 1,
            tilt: 0.11,
            headTilt: -0.08 + Math.sin(t * 2.2) * 0.06,
            wave: q(0.35 + Math.sin(t * 3.5) * 0.25, 14),
          }),
          t,
          true,
          0
        )
      );
      blob(out, -0.85, 0, z + 3.8);

      out.places.push(
        withWeight(
          makeChar("drv2", driverOutfit, 0.95, 0, z + 3.9, {
            expr: u > 0.65 ? "shock" : "nervous",
            blink: lidAt(t, 4),
            facing: -1,
            tilt: -0.06,
            headTilt: 0.15 * Math.sin(t * 1.8),
            look: -0.4,
          }),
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
        y: 2.35 + Math.sin(t * 4) * 0.06,
        z: z + 3.9,
        w: 0.72,
        h: 0.72,
      });
      break;
    }

    case "tanker": {
      const z = ZONES.rig[2];
      // Host strolls along the coastal quay holding clipboard, looking from Export ship to Import ship
      const u = smooth(clamp01((t - 17.0) / 8.5));
      const hx = -1.05 + u * 1.45;
      const walking = u > 0.05 && u < 0.92;
      out.places.push(
        makeChar("host3", hostOutfit, hx, 0, z + 3.8, {
          expr: u > 0.5 ? "stern" : "neutral",
          mode: walking ? "stroll" : "stand",
          phase: walking ? t * 2.1 : 0,
          blink: lidAt(t, 3),
          prop: "clipboard",
          facing: u > 0.5 ? -1 : 1,
          tilt: walking ? 0.08 : 0,
          headTilt: Math.sin(t * 2.0) * 0.07,
          look: u > 0.5 ? -0.35 : 0.35,
        })
      );
      blob(out, hx, 0, z + 3.8);
      break;
    }

    case "apm": {
      const z = ZONES.apm[2];
      const spiked = t >= 32.5;
      out.places.push(
        withWeight(
          makeChar("host4", hostOutfit, -1.2, 0, z + 0.4, {
            expr: "stern",
            blink: lidAt(t, 3),
            prop: "clipboard",
            facing: 1,
            tilt: 0.07,
            headTilt: -0.06,
          }),
          t,
          true,
          0
        )
      );
      blob(out, -1.2, 0, z + 0.4);

      out.places.push(
        withWeight(
          makeChar("drv4", driverOutfit, 1.25, 0, z + 0.4, {
            expr: spiked ? "shock" : "nervous",
            blink: lidAt(t, 1),
            facing: -1,
            tilt: spiked ? -0.14 : 0.04,
            headTilt: spiked ? -0.14 : 0.06,
            wave: spiked ? q(0.6 + Math.sin(t * 8) * 0.35, 16) : undefined,
          }),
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
        withWeight(
          makeChar("drv5", driverOutfit, -1.25, 0, z + 0.4, {
            expr: stamped ? "laugh" : "smile",
            blink: lidAt(t, 1),
            facing: 1,
            tilt: stamped ? -0.08 : 0.09,
            headTilt: stamped ? -0.10 : 0.06,
            wave: stamped ? q(Math.sin(t * 7) * 0.6, 16) : undefined,
          }),
          t,
          true,
          0
        )
      );
      blob(out, -1.25, 0, z + 0.4);

      out.places.push(
        withWeight(
          makeChar("host5", hostOutfit, 1.3, 0, z + 0.3, {
            expr: stamped ? "laugh" : "grin",
            blink: lidAt(t, 3),
            facing: -1,
            tilt: stamped ? 0.06 : -0.06,
            headTilt: Math.sin(t * 2.5) * 0.07,
            wave: stamped ? q(Math.sin(t * 7) * 0.8, 16) : 0.3,
          }),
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
      const react = t >= 54.5;
      out.places.push(
        withWeight(
          makeChar("host6", hostOutfit, -1.25, 0, z + 1.0, {
            expr: "shock",
            blink: lidAt(t, 3),
            facing: 1,
            tilt: -0.08,
            headTilt: -0.14,
            look: 0.3,
            wave: q(0.4 + Math.sin(t * 4) * 0.25, 12),
          }),
          t,
          true,
          0
        )
      );
      blob(out, -1.25, 0, z + 1.0);

      out.places.push(
        withWeight(
          makeChar("v6", VILLAGER(1), 1.25, 0, z + 1.0, {
            expr: react ? "shock" : "grin",
            blink: lidAt(t, 5),
            facing: -1,
            tilt: react ? 0.09 : 0,
            headTilt: react ? -0.12 : 0.05,
          }),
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
      // Smuggler walks/sneaks in from the left before LEAK_X_T, then gets slammed back on blocked
      const walkU = smooth(clamp01((t - 61.4) / 3.8));
      const sx = -1.65 + walkU * 0.72;
      if (!blocked && walkU < 0.95) {
        out.places.push(makeSideWalk("smug7w", smugOutfit, sx, 0, z + 0.7, t * 2.3, "smug", false, lidAt(t, 6)));
      } else {
        out.places.push(
          withWeight(
            makeChar("smug7", smugOutfit, sx, 0, z + 0.7, {
              expr: blocked ? "pained" : "smug",
              blink: lidAt(t, 6),
              facing: 1,
              tilt: blocked ? -0.18 : 0.08,
              headTilt: blocked ? 0.16 : -0.06,
              wave: blocked ? q(Math.sin(t * 9) * 0.4, 12) : undefined,
            }),
            t,
            !blocked,
            0
          )
        );
      }
      blob(out, sx, 0, z + 0.7);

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
      // Driver steps up toward the pump (72.05..75.0s), leans in to tap, then cheers
      const stepU = smooth(clamp01((t - 72.05) / 2.8));
      const dx = 1.35 - stepU * 0.63;
      out.places.push(
        withWeight(
          makeChar("drv8", driverOutfit, dx, 0, z + 0.65, {
            expr: tapped ? "laugh" : "smile",
            mode: stepU < 0.95 ? "stroll" : "stand",
            phase: stepU < 0.95 ? t * 2.2 : 0,
            blink: lidAt(t, 1),
            facing: -1,
            tilt: tapped ? 0.06 : -0.10,
            headTilt: tapped ? -0.10 : 0.04,
            wave: tapped ? q(Math.sin(t * 7) * 0.8, 16) : undefined,
          }),
          t,
          stepU >= 0.95,
          0
        )
      );
      blob(out, dx, 0, z + 0.65);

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
      const u = clamp01((t - 84.55) / 6.0);
      out.places.push(
        withWeight(
          makeChar("drv9", driverOutfit, -0.45, 0, z + 0.6, {
            expr: u > 0.6 ? "laugh" : "grin",
            blink: lidAt(t, 1),
            facing: 1,
            headTilt: -0.12 * u,
            look: 0.35,
          }),
          t,
          true,
          0
        )
      );
      blob(out, -0.45, 0, z + 0.6);

      out.places.push(
        withWeight(
          makeChar("v9", VILLAGER(2), -1.35, 0, z + 0.35, {
            expr: "smile",
            blink: lidAt(t, 7),
            facing: 1,
            headTilt: -0.08 * u,
            look: 0.3,
          }),
          t,
          true,
          0.45,
          0.015
        )
      );
      blob(out, -1.35, 0, z + 0.35);
      break;
    }

    case "savings": {
      const z = ZONES.highway[2];
      const sealed = t >= SAVE_SEAL_T;
      out.places.push(
        withWeight(
          makeChar("host10", hostOutfit, -1.1, 0, z + 0.4, {
            expr: sealed ? "laugh" : "grin",
            blink: lidAt(t, 3),
            facing: 1,
            tilt: 0.06,
            headTilt: Math.sin(t * 2.5) * 0.08,
            wave: sealed ? q(Math.sin(t * 6) * 0.6, 16) : 0.3,
          }),
          t,
          true,
          0
        )
      );
      blob(out, -1.1, 0, z + 0.4);

      out.places.push(
        withWeight(
          makeChar("v10", VILLAGER(0), 1.15, 0, z + 0.4, {
            expr: "laugh",
            blink: lidAt(t, 8),
            facing: -1,
            tilt: -0.06,
            headTilt: -0.08,
            wave: sealed ? q(-Math.sin(t * 6) * 0.6, 16) : undefined,
          }),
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
      const walkU = smooth(clamp01((t - 102.85) / 3.0));
      const pz = z + 0.45 + walkU * 0.65;
      const wv = q(Math.sin(t * Math.PI * BEAT_HZ * 2) * 0.8, 20);
      out.places.push(
        withWeight(
          makeChar("host11", hostOutfit, -0.82, 0, pz, {
            expr: "laugh",
            mode: walkU < 0.95 ? "stroll" : "stand",
            phase: walkU < 0.95 ? t * 2.2 : 0,
            blink: lidAt(t, 3),
            wave: wv,
            headTilt: Math.sin(t * 2.8) * 0.08,
            facing: 0,
          }),
          t,
          walkU >= 0.95,
          0,
          0.02
        )
      );
      blob(out, -0.82, 0, pz);

      out.places.push(
        withWeight(
          makeChar("drv11", driverOutfit, 0.82, 0, pz, {
            expr: "grin",
            mode: walkU < 0.95 ? "stroll" : "stand",
            phase: walkU < 0.95 ? t * 2.2 + 0.5 : 0,
            blink: lidAt(t, 1),
            wave: -wv,
            headTilt: -Math.sin(t * 2.8) * 0.08,
            facing: 0,
          }),
          t,
          walkU >= 0.95,
          0.4,
          0.018
        )
      );
      blob(out, 0.82, 0, pz);
      break;
    }
  }

  return out;
};
