// Cast as lit flat sprites in the 3D world for "Moh Tanyer: Durian & Sawit".
// Uses Pool, Actor (cardShade + NOINK), Fx (unlit cards + multiply contact blobs), and per-shot staging.
import * as THREE from "three";
import {
  Pen,
  bodyFront,
  bodySide,
  FARMER,
  FARMER_BATIK,
  MIDDLEMAN,
  INSPECTOR,
  CUSTOMS,
  VILLAGER,
  fxBurst,
  fxStars,
  fxCreak,
  fxShadow,
  fxContact,
  fxRedX,
  fxTulenCheck,
  fxQuestion,
  Outfit,
  Expr,
  FrontOpts,
  SideOpts,
} from "./toon";
import {
  FPS,
  D0,
  SHOTS,
  ZONES,
  QR_SCAN_T,
  VAULT_LOCK_T,
  EUDR_SLAM_T,
  ALERT_PING_T,
  XRAY_STAMP_T,
  clamp01,
  smooth,
} from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 1;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) {
      const l = want.get(r.key);
      if (l) l.push(r);
      else want.set(r.key, [r]);
    }
    for (const [key, e] of this.live) {
      if (!want.has(key)) {
        this.live.delete(key);
        this.free.push(e);
      }
    }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0];
        const i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, e.w, e.h);
        g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

const blank = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 2;
  return new THREE.CanvasTexture(c);
})();
export const SU = 0.00216;
const BODY = (() => {
  const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU);
  g.translate(0, (975 - 500) * SU, 0);
  return g;
})();
const CARD = new THREE.PlaneGeometry(1, 1);
const ROOTS = new Set<THREE.Object3D>();

export class Actor {
  mesh: THREE.Mesh;
  mat: THREE.MeshLambertMaterial;
  dmat: THREE.MeshDepthMaterial;
  r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => {
      const rt = r.getRenderTarget();
      CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920;
    };
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = true;
    this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ";
    this.mesh.renderOrder = 1;
    this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() {
    const t = this.r?.tex;
    if (t) {
      this.mat.map = t;
      this.dmat.map = t;
    }
  }
}

export class Fx {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  soft: THREE.MeshBasicMaterial;
  blob: THREE.MeshBasicMaterial;
  r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false;
    this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) {
    this.mesh.material = soft ? this.soft : this.mat;
  }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) {
        t.generateMipmaps = false;
        t.minFilter = THREE.LinearFilter;
        t.needsUpdate = true;
      }
      this.blob.map = t;
      this.mesh.material = this.blob;
      this.mesh.renderOrder = 0.5;
    } else {
      this.mat.map = t;
      this.soft.map = t;
      this.mesh.renderOrder = 0;
    }
  }
}

export type Place = {
  key: string;
  draw: (p: Pen) => void;
  x: number;
  y: number;
  z: number;
  scale?: number;
  mirror?: boolean;
  yaw?: number;
  roll?: number;
  sx?: number;
  sy?: number;
  size?: [number, number, number];
};
export type FxPlace = {
  key: string;
  cw: number;
  ch: number;
  draw: (p: Pen) => void;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  flat?: boolean;
  rot?: number;
  soft?: boolean;
};
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };
export type Stage = { places: Place[]; fx: FxPlace[] };

const hh = (i: number, s = 0) => {
  const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const q = (v: number, n = 120) => Math.round(v * n) / n;
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [720, 1200, 1.2] : d < 6.5 ? [600, 1000, 1.0] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: "day" | "golden" = "day";
const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => {
    if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o;
  });
  return s as THREE.DirectionalLight | null;
};
const findSun = (cam: CamInfo, out: THREE.Vector3) => {
  if (cam.sun) return out.copy(cam.sun).normalize();
  let best: THREE.DirectionalLight | null = null;
  let err = Infinity;
  for (const r of ROOTS) {
    if (!r.parent) continue;
    const s = sunOf(r);
    if (!s) continue;
    const d = tmp.copy(s.target.position).sub(cam.pos);
    const e = Math.abs(d.dot(cam.right)) / (d.length() || 1);
    if (e < err) {
      err = e;
      best = s;
    }
  }
  return best ? out.copy(best.position).sub(best.target.position).normalize() : out;
};
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1);
  const sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
const person = (
  cam: CamInfo,
  who: Who,
  x: number,
  y: number,
  z: number,
  view: { side: boolean; mirror: boolean },
  fo: FrontOpts,
  so: SideOpts,
  scale = 1
): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror;
  const light = light2D(cam, mirror);
  const seed = (who.i % 7) + 1;
  const f2: FrontOpts = { ...fo, light, seed };
  const s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key,
    x,
    y,
    z,
    scale,
    mirror,
    draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};

const CONTACT: Record<"day" | "golden", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => {
  const c = clamp01(v);
  return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
};
const hexOf = (c: [number, number, number], k: number) =>
  "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");

const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1;
  const ox = -SUN.x / hl;
  const oz = -SUN.z / hl;
  const rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc;
    const h = len + 0.55 * sc;
    const c = 0.3 * h;
    const tc = hexOf(TAIL, k);
    out.fx.push({
      key: `blob|shadow|${tc}`,
      cw: 128,
      ch: 256,
      draw: (p) => fxShadow(p, tc),
      x: x + ox * c,
      y: y + 0.018,
      z: z + oz * c,
      w: 0.72 * sc,
      h,
      flat: true,
      rot,
    });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({
    key: `blob|contact|${cc}`,
    cw: 128,
    ch: 128,
    draw: (p) => fxContact(p, cc),
    x: x + ox * 0.03 * sc,
    y: y + 0.022,
    z: z + oz * 0.03 * sc,
    w: 0.52 * sc,
    h: 0.4 * sc,
    flat: true,
    rot,
  });
};


// Musical beat-locked bounce & squash-stretch (matches 116 BPM in audio/music.py).
const BEAT_HZ = 116 / 60;
const beatEnv = (t: number, phase = 0) => {
  const u = ((t * BEAT_HZ + phase) % 1 + 1) % 1;
  return u < 0.55 ? Math.sin((u / 0.55) * Math.PI) : 0;
};

const withBeatBounce = (
  p: Place,
  t: number,
  active: boolean,
  phase = 0,
  amp = 0.026,
  stretch = 0.028,
  tilt = 0.018
): Place => {
  if (!active) return p;
  const b = beatEnv(t, phase);
  if (b <= 0.001) return p;
  const sc = p.scale ?? 1;
  const sway = Math.sin(Math.PI * t * BEAT_HZ + phase * Math.PI * 2);
  return {
    ...p,
    y: p.y + b * amp,
    roll: (p.roll ?? 0) + sway * tilt * b,
    sx: sc * (1 - stretch * 0.75 * b),
    sy: sc * (1 + stretch * b),
  };
};

const hammerK = (t: number, hitT: number) => {
  const n = (t - hitT) * FPS;
  if (n >= -11 && n < -7) return 1 - smooth((n + 11) / 4);
  if (n >= -7 && n < 0) return 0;
  return 1;
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);

  const farmer: Who = { i: 1, o: FARMER, okey: "farmer" };
  const farmerBatik: Who = { i: 1, o: FARMER_BATIK, okey: "farmerBatik" };
  const middleman: Who = { i: 2, o: MIDDLEMAN, okey: "middleman" };
  const inspector: Who = { i: 3, o: INSPECTOR, okey: "inspector" };
  const customs: Who = { i: 4, o: CUSTOMS, okey: "customs" };

  switch (s.scene) {
    case "hook": {
      const x0 = ZONES.hook;
      const talking = t >= 0.55 && t <= 6.05;
      const wv = talking ? q(Math.sin(t * Math.PI * BEAT_HZ * 2), 30) : undefined;
      out.places.push(
        withBeatBounce(
          person(cam, farmer, x0 - 1.05, D0, 0.9, { side: false, mirror: false }, { mode: "stand", expr: "smile", wave: wv, blink: lidAt(t, 1), facing: 1 }, {}),
          t, talking, 0.0, 0.024, 0.026, 0.016
        )
      );
      out.places.push(
        withBeatBounce(
          person(cam, inspector, x0 + 1.15, D0, 0.95, { side: false, mirror: false }, { mode: "stand", expr: "nervous", prop: "scanner", blink: lidAt(t, 3), facing: -1 }, {}),
          t, talking, 0.5, 0.02, 0.022, 0.014
        )
      );
      blob(out, x0 - 1.05, D0, 0.9);
      blob(out, x0 + 1.15, D0, 0.95);
      out.fx.push({ key: "qmark_hook", cw: 300, ch: 300, draw: fxQuestion, x: x0 + 0.55, y: D0 + 2.35 + 0.08 * Math.sin(t * Math.PI * BEAT_HZ), z: 0.45, w: 0.72, h: 0.72 });
      break;
    }

    case "tunnel": {
      const x0 = ZONES.tunnel;
      const walk = clamp01((t - 6.8) / 5.2);
      const walking = walk > 0 && walk < 1;
      const mx = x0 - 1.5 + walk * 2.8;
      const stepB = walking ? beatEnv(t, 0.0) : 0;
      const p = person(
        cam,
        middleman,
        mx,
        D0 + 0.1 + stepB * 0.055,
        0.65,
        { side: true, mirror: false },
        {},
        { mode: walking ? "march" : "stand", phase: q((t * BEAT_HZ * 0.5) % 1, 60), expr: "smug", blink: lidAt(t, 2), stride: walking ? 0.9 : 0 }
      );
      if (walking) {
        p.roll = -0.025 + Math.sin(t * Math.PI * BEAT_HZ) * 0.018;
        p.sx = 1 - 0.025 * stepB;
        p.sy = 1 + 0.032 * stepB;
      }
      out.places.push(p);
      blob(out, mx, D0 + 0.1, 0.65, 1.05);
      break;
    }

    case "orchard_qa": {
      const x0 = ZONES.orchard;
      const talking = t >= 13.9 && t <= 16.25;
      out.places.push(
        withBeatBounce(
          person(cam, farmer, x0 - 1.0, D0, 0.6, { side: false, mirror: false }, { mode: "stand", expr: "nervous", blink: lidAt(t, 1), facing: 1 }, {}),
          t, talking, 0.0, 0.024, 0.026, 0.016
        )
      );
      out.places.push(
        withBeatBounce(
          person(cam, inspector, x0 + 1.05, D0, 0.55, { side: false, mirror: false }, { mode: "stand", expr: "smile", prop: "scanner", blink: lidAt(t, 3), facing: -1 }, {}),
          t, talking, 0.5, 0.02, 0.022, 0.014
        )
      );
      blob(out, x0 - 1.0, D0, 0.6);
      blob(out, x0 + 1.05, D0, 0.55);
      out.fx.push({ key: "qmark", cw: 300, ch: 300, draw: fxQuestion, x: x0 - 1.0, y: D0 + 2.55 + 0.08 * Math.sin(t * Math.PI * BEAT_HZ), z: 0.6, w: 0.7, h: 0.7 });
      break;
    }

    case "qr_tree": {
      const x0 = ZONES.orchard + 3.5;
      const scanned = t >= QR_SCAN_T;
      const active = (t >= 17.0 && t <= 21.5) || (t >= QR_SCAN_T && t <= QR_SCAN_T + 1.6);
      out.places.push(
        withBeatBounce(
          person(
            cam,
            inspector,
            x0 - 0.95,
            D0,
            0.9,
            { side: false, mirror: false },
            { mode: "stand", expr: scanned ? "grin" : "smile", prop: "scanner", blink: lidAt(t, 3), facing: 1 },
            {}
          ),
          t, active, 0.0, scanned ? 0.032 : 0.018, scanned ? 0.032 : 0.02, 0.015
        )
      );
      blob(out, x0 - 0.95, D0, 0.9);
      if (t >= QR_SCAN_T && t < QR_SCAN_T + 0.55) {
        const u = (t - QR_SCAN_T) / 0.55;
        out.fx.push({ key: `qrburst${q(u, 30)}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, q(u, 30), "#4ef59c"), x: x0, y: D0 + 1.5, z: 0.35, w: 1.3, h: 1.3 });
      }
      break;
    }

    case "vault": {
      const x0 = ZONES.vault;
      const locked = t >= VAULT_LOCK_T;
      const recoil = locked ? Math.max(0, Math.sin((t - VAULT_LOCK_T) * 10)) * 0.25 : 0;
      const reacting = t >= VAULT_LOCK_T - 0.35 && t <= VAULT_LOCK_T + 1.8;
      out.places.push(
        withBeatBounce(
          person(
            cam,
            middleman,
            x0 + 1.55 + recoil,
            D0 + 0.12,
            0.7,
            { side: false, mirror: false },
            { mode: "stand", expr: locked ? "dazed" : "stern", prop: ["hammer", q(hammerK(t, VAULT_LOCK_T), 30)], blink: lidAt(t, 2), facing: -1 },
            {}
          ),
          t, reacting, 0.0, 0.035, 0.035, 0.025
        )
      );
      blob(out, x0 + 1.55 + recoil, D0 + 0.12, 0.7, 1.05);
      if (locked) {
        const u = q((t * 0.9) % 1, 30);
        out.fx.push({ key: `stars${u}`, cw: 420, ch: 210, draw: (p) => fxStars(p, u), x: x0 + 1.55 + recoil, y: D0 + 2.5, z: 0.7, w: 0.85, h: 0.42 });
      }
      break;
    }

    case "palm": {
      const x0 = ZONES.palm;
      const active = t >= 32.9 && t <= 35.95;
      const wv = active ? q(Math.sin(t * Math.PI * BEAT_HZ * 2), 30) : undefined;
      out.places.push(
        withBeatBounce(
          person(cam, farmer, x0 - 0.85, D0, 1.2, { side: false, mirror: false }, { mode: "stand", expr: "grin", wave: wv, blink: lidAt(t, 1), facing: 1 }, {}),
          t, active, 0.0, 0.028, 0.028, 0.02
        )
      );
      blob(out, x0 - 0.85, D0, 1.2);
      break;
    }

    case "eudr": {
      const x0 = ZONES.eudr;
      const slammed = t >= EUDR_SLAM_T;
      const reacting = t >= EUDR_SLAM_T && t <= EUDR_SLAM_T + 1.6;
      out.places.push(
        person(
          cam,
          customs,
          x0 + 1.45,
          D0 + 0.08,
          0.9,
          { side: false, mirror: false },
          { mode: "stand", expr: "stern", prop: "clipboard", blink: lidAt(t, 4), facing: -1 },
          {}
        )
      );
      out.places.push(
        withBeatBounce(
          person(
            cam,
            middleman,
            x0 - 1.55,
            D0 + 0.08,
            1.1,
            { side: false, mirror: false },
            { mode: "stand", expr: slammed ? "shock" : "nervous", blink: lidAt(t, 2), facing: 1 },
            {}
          ),
          t, reacting, 0.0, 0.038, 0.036, 0.025
        )
      );
      blob(out, x0 + 1.45, D0 + 0.08, 0.9, 1.05);
      blob(out, x0 - 1.55, D0 + 0.08, 1.1, 1.05);
      if (slammed) {
        const u = clamp01((t - EUDR_SLAM_T) / 0.5);
        out.fx.push({ key: `redx${q(u, 20)}`, cw: 500, ch: 500, draw: (p) => fxRedX(p, q(u, 20)), x: x0, y: D0 + 2.3, z: 0.6, w: 1.7, h: 1.7 });
      }
      break;
    }

    case "satellite": {
      const x0 = ZONES.sat;
      for (let i = 0; i < 3; i++) {
        const vx = x0 - 2.0 + i * 2.0;
        const vz = 1.5 - (i % 2) * 1.2;
        out.places.push(
          person(cam, { i: 30 + i, o: VILLAGER(i), okey: `v${i}` }, vx, D0, vz, { side: false, mirror: false }, { mode: "stand", expr: "smile", blink: lidAt(t, 30 + i) }, {}, 0.9)
        );
        blob(out, vx, D0, vz, 0.9);
      }
      break;
    }

    case "geosawit": {
      const x0 = ZONES.geo;
      const alert = t >= ALERT_PING_T;
      const reacting = t >= ALERT_PING_T && t <= ALERT_PING_T + 1.8;
      out.places.push(
        withBeatBounce(
          person(
            cam,
            inspector,
            x0 - 1.1,
            D0 + 0.1,
            0.7,
            { side: false, mirror: false },
            { mode: "stand", expr: alert ? "shock" : "stern", prop: "clipboard", blink: lidAt(t, 3), facing: 1 },
            {}
          ),
          t, reacting, 0.0, 0.032, 0.032, 0.022
        )
      );
      blob(out, x0 - 1.1, D0 + 0.1, 0.7);
      if (alert) {
        const u = q((t * 1.8) % 1, 25);
        out.fx.push({ key: `creak${u}`, cw: 300, ch: 300, draw: (p) => fxCreak(p, u), x: x0 + 0.55, y: D0 + 2.7, z: 0.2, w: 0.9, h: 0.9 });
      }
      break;
    }

    case "cert": {
      const x0 = ZONES.cert;
      const celebrating = t >= 54.5 && t <= 57.6;
      const wv = celebrating ? q(Math.sin(t * Math.PI * BEAT_HZ * 2), 30) : undefined;
      out.places.push(
        withBeatBounce(
          person(cam, farmer, x0 - 1.1, D0, 0.8, { side: false, mirror: false }, { mode: "stand", expr: "laugh", wave: wv, blink: lidAt(t, 1), facing: 1 }, {}),
          t, celebrating, 0.0, 0.032, 0.03, 0.022
        )
      );
      blob(out, x0 - 1.1, D0, 0.8);
      const u = q((t * 1.2) % 1, 20);
      out.fx.push({ key: `certburst${u}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, u, "#ffe066"), x: x0 + 0.7, y: D0 + 1.85, z: -0.18, w: 1.35, h: 1.35 });
      break;
    }

    case "xray": {
      const x0 = ZONES.xray;
      const stamped = t >= XRAY_STAMP_T;
      const reacting = t >= XRAY_STAMP_T && t <= XRAY_STAMP_T + 1.4;
      out.places.push(
        withBeatBounce(
          person(
            cam,
            customs,
            x0 + 1.45,
            D0 + 0.1,
            1.1,
            { side: false, mirror: false },
            { mode: "stand", expr: stamped ? "grin" : "neutral", prop: "scanner", blink: lidAt(t, 4), facing: -1 },
            {}
          ),
          t, reacting, 0.0, 0.028, 0.028, 0.018
        )
      );
      blob(out, x0 + 1.45, D0 + 0.1, 1.1, 1.05);
      if (stamped) {
        const u = clamp01((t - XRAY_STAMP_T) / 0.45);
        out.fx.push({ key: `tulen${q(u, 20)}`, cw: 500, ch: 500, draw: (p) => fxTulenCheck(p, q(u, 20)), x: x0, y: D0 + 2.5, z: 0.5, w: 1.5, h: 1.5 });
      }
      break;
    }

    case "port": {
      const x0 = ZONES.port;
      const qy = D0 + 0.22;
      const celebrating = t >= 63.9 && t <= 71.8;
      const wv = celebrating ? q(Math.sin(t * Math.PI * BEAT_HZ * 2), 30) : undefined;
      out.places.push(
        withBeatBounce(
          person(cam, farmerBatik, x0 - 0.55, qy, 0.9, { side: false, mirror: false }, { mode: "stand", expr: "laugh", wave: wv, blink: lidAt(t, 1), facing: 0 }, {}),
          t, celebrating, 0.0, 0.032, 0.03, 0.02
        )
      );
      blob(out, x0 - 0.55, qy, 0.9);
      out.places.push(
        person(cam, middleman, x0 + 2.15, qy, 0.55, { side: false, mirror: false }, { mode: "stand", expr: "pained", blink: lidAt(t, 2), facing: -1 }, {}, 0.95)
      );
      blob(out, x0 + 2.15, qy, 0.55, 0.95);
      for (let i = 0; i < 6; i++) {
        const vx = [-2.2, -1.35, -0.5, 0.45, 1.2, 1.85][i] + x0;
        const vz = -1.4 + (i % 2) * 0.85;
        const hop = celebrating ? beatEnv(t, (i % 2) * 0.5) * 0.095 : 0;
        const vw = celebrating && i % 2 === 0 ? q(Math.sin(t * Math.PI * BEAT_HZ * 2 + i), 30) : undefined;
        const vp = person(cam, { i: 50 + i, o: VILLAGER(i), okey: `v${i}` }, vx, qy + hop, vz, { side: false, mirror: false }, { mode: "stand", expr: "grin", wave: vw, blink: lidAt(t, 50 + i) }, {}, 0.92);
        if (hop > 0.001) {
          const k = hop / 0.095;
          vp.roll = Math.sin(t * Math.PI * BEAT_HZ + i) * 0.022 * k;
          vp.sx = 0.92 * (1 - 0.025 * k);
          vp.sy = 0.92 * (1 + 0.035 * k);
        }
        out.places.push(vp);
        blob(out, vx, qy, vz, 0.92, hop > 0.01 ? 0.7 : 1);
      }
      break;
    }
  }
  return out;
};
