// Static scenery and painted Malaysian props for "Moh Tanyer: Durian & Sawit".
// Uses Batch (one merged mesh per material) + twoTone Lambert materials + painted Canvas2D textures.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { D0, ZONES } from "./story";
import { ctex, grassHD, cobbleHD, stoneHD, beamHD, roofHD, brick, planksHD, water, rng } from "./paint";
import { twoTone } from "./shade";

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ---------------- materials (shared, cached) ----------------
const mats = new Map<string, THREE.Material>();
export const lam = (key: string, make: () => THREE.MeshLambertMaterialParameters) => {
  let m = mats.get(key) as THREE.MeshLambertMaterial | undefined;
  if (!m) {
    m = twoTone(new THREE.MeshLambertMaterial(make()));
    mats.set(key, m);
  }
  return m;
};

// ---------------- geometry helpers ----------------
const f32 = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => {
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) {
    for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
  }
  return new THREE.Float32BufferAttribute(out, a.itemSize);
};

export const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, u1 = 1, v1 = 1, u0 = 0, v0 = 0) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c, a, c, d].flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 2, 3, 4, 5].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2));
  return g;
};

export const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c].flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 2].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2));
  return g;
};

export const boxGeo = (min: THREE.Vector3, max: THREE.Vector3, tile = 0, bottom = false) => {
  const [x0, y0, z0] = [min.x, min.y, min.z];
  const [x1, y1, z1] = [max.x, max.y, max.z];
  const t = (a: number) => (tile ? a / tile : 1);
  const w = x1 - x0;
  const h = y1 - y0;
  const d = z1 - z0;
  const faces = [
    quad(V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1), t(w), t(h)),
    quad(V(x1, y0, z0), V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0), t(w), t(h)),
    quad(V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0), t(d), t(h)),
    quad(V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1), t(d), t(h)),
    quad(V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0), t(w), t(d)),
  ];
  if (bottom) faces.push(quad(V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1), t(w), t(d)));
  return mergeGeometries(faces, false);
};

export class Batch {
  private g = new Map<THREE.Material, THREE.BufferGeometry[]>();
  add(geo: THREE.BufferGeometry, mat: THREE.Material, m?: THREE.Matrix4) {
    const src = geo.index ? geo.toNonIndexed() : geo;
    const x = new THREE.BufferGeometry();
    x.setAttribute("position", f32(src.attributes.position));
    if (src.attributes.normal) x.setAttribute("normal", f32(src.attributes.normal));
    else x.computeVertexNormals();
    x.setAttribute(
      "uv",
      src.attributes.uv ? f32(src.attributes.uv) : new THREE.Float32BufferAttribute(new Float32Array(src.attributes.position.count * 2), 2)
    );
    if (m) x.applyMatrix4(m);
    const l = this.g.get(mat);
    if (l) l.push(x);
    else this.g.set(mat, [x]);
  }
  build(parent: THREE.Object3D, cast = true) {
    for (const [mat, list] of this.g) {
      const mesh = new THREE.Mesh(mergeGeometries(list, false), mat);
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      parent.add(mesh);
    }
    this.g.clear();
  }
}

// ---------------- custom painted Canvas2D textures ----------------
export const crateTex = (label: string, bg: string, fg: string, border = "#5c3b1e") =>
  ctex(`crate_${label}_${bg}`, 256, 256, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);
    // wood slats
    g.strokeStyle = "rgba(60,35,15,0.28)";
    g.lineWidth = 4;
    for (let y = 32; y < 256; y += 48) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(256, y);
      g.stroke();
    }
    // outer frame
    g.strokeStyle = border;
    g.lineWidth = 22;
    g.strokeRect(11, 11, 234, 234);
    g.strokeStyle = "#241726";
    g.lineWidth = 4;
    g.strokeRect(22, 22, 212, 212);
    // label badge
    g.fillStyle = "#fff8e8";
    g.fillRect(36, 86, 184, 84);
    g.strokeStyle = "#241726";
    g.lineWidth = 4;
    g.strokeRect(36, 86, 184, 84);
    g.fillStyle = fg;
    g.font = "900 40px 'Arial Black', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(label, 128, 128);
  });

export const qrPlaqueTex = () =>
  ctex("qr_plaque_raub08", 256, 320, (g) => {
    g.fillStyle = "#fffaf0";
    g.fillRect(0, 0, 256, 320);
    g.strokeStyle = "#241726";
    g.lineWidth = 10;
    g.strokeRect(8, 8, 240, 304);
    // header bar
    g.fillStyle = "#2563eb";
    g.fillRect(14, 14, 228, 54);
    g.fillStyle = "#ffffff";
    g.font = "900 28px 'Arial Black', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("#RAUB-08", 128, 41);
    // crisp QR grid
    const r = rng(808);
    const cell = 14;
    const ox = 44;
    const oy = 86;
    g.fillStyle = "#1a1420";
    for (let y = 0; y < 12; y++) {
      for (let x = 0; x < 12; x++) {
        const finder = (x < 3 && y < 3) || (x > 8 && y < 3) || (x < 3 && y > 8);
        if (finder || r() > 0.46) {
          g.fillRect(ox + x * cell, oy + y * cell, cell - 1, cell - 1);
        }
      }
    }
    g.fillStyle = "#16a34a";
    g.font = "bold 20px sans-serif";
    g.fillText("BLOCKCHAIN ID", 128, 284);
  });

export const signTex = (title: string, sub: string, bg: string, fg: string) =>
  ctex(`sign_${title}_${sub}`, 512, 256, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 256);
    g.strokeStyle = "#241726";
    g.lineWidth = 12;
    g.strokeRect(10, 10, 492, 236);
    g.fillStyle = fg;
    g.font = "900 56px 'Arial Black', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(title, 256, 102);
    g.font = "bold 32px sans-serif";
    g.fillText(sub, 256, 174);
  });

export const radarTex = () =>
  ctex("geosawit_radar", 512, 320, (g) => {
    g.fillStyle = "#0e2238";
    g.fillRect(0, 0, 512, 320);
    // grid
    g.strokeStyle = "rgba(56, 189, 248, 0.25)";
    g.lineWidth = 2;
    for (let x = 32; x < 512; x += 48) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, 320);
      g.stroke();
    }
    for (let y = 32; y < 320; y += 48) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(512, y);
      g.stroke();
    }
    // green estate polygon
    g.fillStyle = "rgba(34, 197, 94, 0.35)";
    g.strokeStyle = "#4ade80";
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(110, 210);
    g.lineTo(175, 95);
    g.lineTo(340, 110);
    g.lineTo(395, 225);
    g.lineTo(235, 260);
    g.closePath();
    g.fill();
    g.stroke();
    // red alert zone
    g.fillStyle = "rgba(239, 68, 68, 0.55)";
    g.strokeStyle = "#f87171";
    g.beginPath();
    g.arc(325, 145, 26, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    // header
    g.fillStyle = "#38bdf8";
    g.font = "900 28px sans-serif";
    g.fillText("GeoSawit + e-MSPO LIVE", 24, 38);
  });

export const certTex = () =>
  ctex("cert_mspo", 256, 320, (g) => {
    g.fillStyle = "#fff8dc";
    g.fillRect(0, 0, 256, 320);
    g.strokeStyle = "#b45309";
    g.lineWidth = 10;
    g.strokeRect(12, 12, 232, 296);
    g.fillStyle = "#15803d";
    g.fillRect(28, 28, 200, 52);
    g.fillStyle = "#ffffff";
    g.font = "900 28px sans-serif";
    g.textAlign = "center";
    g.fillText("e-MSPO SAH", 128, 63);
    g.fillStyle = "#1f2937";
    g.font = "bold 20px sans-serif";
    g.fillText("SIJIL TULEN", 128, 122);
    // lines
    g.fillStyle = "#9ca3af";
    for (let y = 152; y < 210; y += 18) g.fillRect(42, y, 172, 6);
    // gold seal
    g.fillStyle = "#f59e0b";
    g.beginPath();
    g.arc(128, 255, 28, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#241726";
    g.lineWidth = 4;
    g.stroke();
  });

// ---------------- procedural Malaysian trees & buildings ----------------
function addDurianTree(b: Batch, x: number, z: number, scale: number, trunkMat: THREE.Material, leafMat: THREE.Material, fruitMat: THREE.Material, withFruits = true) {
  const m = new THREE.Matrix4();
  const trunkH = 3.2 * scale;
  const trunk = new THREE.CylinderGeometry(0.18 * scale, 0.32 * scale, trunkH, 8);
  b.add(trunk, trunkMat, m.makeTranslation(x, D0 + trunkH / 2, z));

  // layered storybook canopy
  const blobs: [number, number, number, number][] = [
    [0, trunkH + 0.9 * scale, 0, 1.35 * scale],
    [-0.85 * scale, trunkH + 0.3 * scale, 0.35 * scale, 0.95 * scale],
    [0.85 * scale, trunkH + 0.35 * scale, -0.3 * scale, 0.95 * scale],
    [0, trunkH + 0.25 * scale, 0.8 * scale, 0.88 * scale],
  ];
  for (const [ox, oy, oz, r] of blobs) {
    const sp = new THREE.IcosahedronGeometry(r, 1);
    b.add(sp, leafMat, m.makeTranslation(x + ox, D0 + oy, z + oz));
  }
  if (withFruits) {
    for (const [fx, fy, fz] of [
      [-0.55 * scale, trunkH - 0.1 * scale, 0.45 * scale],
      [0.55 * scale, trunkH - 0.25 * scale, 0.35 * scale],
      [0.1 * scale, trunkH - 0.35 * scale, -0.55 * scale],
    ]) {
      const dur = new THREE.IcosahedronGeometry(0.22 * scale, 0);
      b.add(dur, fruitMat, m.makeTranslation(x + fx, D0 + fy, z + fz));
    }
  }
}

function addOilPalmTree(b: Batch, x: number, z: number, scale: number, trunkMat: THREE.Material, frondMat: THREE.Material, ffbMat: THREE.Material) {
  const m = new THREE.Matrix4();
  const h = 3.6 * scale;
  const trunk = new THREE.CylinderGeometry(0.22 * scale, 0.34 * scale, h, 8);
  b.add(trunk, trunkMat, m.makeTranslation(x, D0 + h / 2, z));

  // red-orange oil palm FFB bunches under crown
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + 0.4;
    const ffb = new THREE.IcosahedronGeometry(0.26 * scale, 0);
    b.add(ffb, ffbMat, m.makeTranslation(x + Math.cos(a) * 0.34 * scale, D0 + h - 0.25 * scale, z + Math.sin(a) * 0.34 * scale));
  }

  // arching palm fronds
  for (let i = 0; i < 7; i++) {
    const a = (i * Math.PI * 2) / 7;
    const frond = new THREE.BoxGeometry(0.28 * scale, 0.08 * scale, 2.2 * scale);
    frond.translate(0, 0, 1.05 * scale);
    const rot = new THREE.Matrix4()
      .makeTranslation(x, D0 + h + 0.1 * scale, z)
      .multiply(new THREE.Matrix4().makeRotationY(a))
      .multiply(new THREE.Matrix4().makeRotationX(0.35));
    b.add(frond, frondMat, rot);
  }
}

function addShed(b: Batch, x: number, z: number, w: number, h: number, d: number, wallMat: THREE.Material, roofMat: THREE.Material, woodMat: THREE.Material) {
  // posts + back wall + pitched zinc/attap roof
  const hw = w / 2;
  const hd = d / 2;
  for (const px of [-hw + 0.15, hw - 0.15]) {
    for (const pz of [-hd + 0.15, hd - 0.15]) {
      b.add(boxGeo(V(x + px - 0.1, D0, z + pz - 0.1), V(x + px + 0.1, D0 + h, z + pz + 0.1)), woodMat);
    }
  }
  b.add(boxGeo(V(x - hw, D0, z - hd), V(x + hw, D0 + h, z - hd + 0.18), 1), wallMat);
  // pitched roof
  const pk = h + 1.1;
  const ov = 0.45;
  b.add(quad(V(x - hw - ov, D0 + h - 0.1, z + hd + ov), V(x + hw + ov, D0 + h - 0.1, z + hd + ov), V(x + hw + ov, D0 + pk, z), V(x - hw - ov, D0 + pk, z), 2, 1), roofMat);
  b.add(quad(V(x + hw + ov, D0 + h - 0.1, z - hd - ov), V(x - hw - ov, D0 + h - 0.1, z - hd - ov), V(x - hw - ov, D0 + pk, z), V(x + hw + ov, D0 + pk, z), 2, 1), roofMat);
}


function addFence(b: Batch, x0: number, x1: number, z: number, woodMat: THREE.Material) {
  const m = new THREE.Matrix4();
  for (let x = x0; x <= x1 + 0.01; x += 1.6) {
    const post = new THREE.BoxGeometry(0.12, 0.95, 0.12);
    b.add(post, woodMat, m.makeTranslation(x, D0 + 0.475, z));
  }
  const len = x1 - x0;
  for (const ry of [0.35, 0.72]) {
    const rail = new THREE.BoxGeometry(len, 0.08, 0.06);
    b.add(rail, woodMat, m.makeTranslation((x0 + x1) / 2, D0 + ry, z));
  }
}

function addTufts(b: Batch, cx: number, span: number, zMin: number, zMax: number, count: number, leafA: THREE.Material, leafB: THREE.Material, flowerMat: THREE.Material, seed: number) {
  const r = rng(seed);
  const m = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    const x = cx + (r() - 0.5) * span;
    const z = zMin + r() * (zMax - zMin);
    const sc = 0.7 + r() * 0.65;
    const mat = i % 2 === 0 ? leafA : leafB;
    const tuft = new THREE.ConeGeometry(0.16 * sc, 0.36 * sc, 5);
    b.add(tuft, mat, m.makeTranslation(x, D0 + 0.18 * sc, z));
    if (i % 3 === 0) {
      const fl = new THREE.IcosahedronGeometry(0.07 * sc, 0);
      b.add(fl, flowerMat, m.makeTranslation(x + 0.14 * sc, D0 + 0.12 * sc, z + 0.08 * sc));
    }
  }
}

function addDurianBasket(b: Batch, x: number, z: number, woodMat: THREE.Material, durianMat: THREE.Material) {
  b.add(boxGeo(V(x - 0.38, D0, z - 0.38), V(x + 0.38, D0 + 0.42, z + 0.38)), woodMat);
  const m = new THREE.Matrix4();
  for (const [ox, oy, oz] of [
    [-0.14, 0.48, -0.1],
    [0.14, 0.48, 0.1],
    [0.0, 0.56, -0.02],
  ]) {
    b.add(new THREE.IcosahedronGeometry(0.15, 0), durianMat, m.makeTranslation(x + ox, D0 + oy, z + oz));
  }
}

function addBollard(b: Batch, x: number, z: number, darkMat: THREE.Material, capMat: THREE.Material) {
  const m = new THREE.Matrix4();
  b.add(new THREE.CylinderGeometry(0.11, 0.13, 0.68, 8), darkMat, m.makeTranslation(x, D0 + 0.34, z));
  b.add(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 8), capMat, m.makeTranslation(x, D0 + 0.68, z));
}

// ---------------- build all static Malaysian zones ----------------
export function buildTaniWorld(root: THREE.Group) {
  const b = new Batch();
  const M = {
    grass: lam("grassHD", () => ({ map: grassHD() })),
    soil: lam("soilHD", () => ({ color: "#8c6239" })),
    cobble: lam("cobbleHD", () => ({ map: cobbleHD() })),
    wood: lam("woodHD", () => ({ map: beamHD() })),
    planks: lam("planksHD", () => ({ map: planksHD() })),
    brick: lam("brick", () => ({ map: brick() })),
    stone: lam("stoneHD", () => ({ map: stoneHD("stone_tani") })),
    roofRed: lam("roofRed", () => ({ map: roofHD("#c85a48") })),
    roofGreen: lam("roofGreen", () => ({ map: roofHD("#3f8a5c") })),
    roofBlue: lam("roofBlue", () => ({ map: roofHD("#3b6ea5") })),
    trunk: lam("trunk", () => ({ color: "#7b5336" })),
    leafA: lam("leafA", () => ({ color: "#4da342" })),
    leafB: lam("leafB", () => ({ color: "#64b84d" })),
    durian: lam("durian", () => ({ color: "#9eb83b" })),
    ffb: lam("ffb", () => ({ color: "#e34f26" })),
    hill: lam("hill", () => ({ color: "#5e9e4c" })),
    hillFar: lam("hillFar", () => ({ color: "#4b8554" })),
    crateRaub: lam("crateRaub", () => ({ map: crateTex("RAUB", "#d99b52", "#15803d") })),
    crateFake: lam("crateFake", () => ({ map: crateTex("FAKE", "#c47d53", "#b91c1c") })),
    crateMspo: lam("crateMspo", () => ({ map: crateTex("MSPO", "#d9a94e", "#1d4ed8") })),
    metalDark: lam("metalDark", () => ({ color: "#3d4656" })),
    metalLight: lam("metalLight", () => ({ color: "#9aa5b4" })),
    gold: lam("gold", () => ({ color: "#f59e0b" })),
    sea: lam("seaHD", () => ({ map: water() })),
    flower: lam("flower", () => ({ color: "#fde047" })),
    contGreen: lam("contGreen", () => ({ color: "#15803d" })),
    shipRed: lam("shipRed", () => ({ color: "#b9382c" })),
    shipWhite: lam("shipWhite", () => ({ color: "#eef2f6" })),
    signRaub: lam("signRaub", () => ({ map: signTex("MUSANG KING", "RAUB PAHANG", "#14532d", "#fde047") })),
    signEudr: lam("signEudr", () => ({ map: signTex("EUDR", "SEKAT HUTAN HARAM", "#991b1b", "#ffffff") })),
    signPort: lam("signPort", () => ({ map: signTex("PELABUHAN", "EKSPORT SAH", "#1e3a8a", "#fde047") })),
    radar: lam("radar", () => ({ map: radarTex() })),
    cert: lam("cert", () => ({ map: certTex() })),
    qr: lam("qr", () => ({ map: qrPlaqueTex() })),
  };

  // Lush ground plane for land zones (-70 to 550), leaving port (x >= 550) as open ocean
  const gnd = new THREE.PlaneGeometry(620, 420);
  gnd.rotateX(-Math.PI / 2);
  const uv = gnd.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 155, uv.getY(i) * 105);
  b.add(gnd, M.grass, new THREE.Matrix4().makeTranslation(240, D0, 0));

  // Open harbor ocean plane for port zone (x = 550 to 730) + behind xray/port
  const ocean = new THREE.PlaneGeometry(180, 420);
  ocean.rotateX(-Math.PI / 2);
  const ouv = ocean.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < ouv.count; i++) ouv.setXY(i, ouv.getX(i) * 28, ouv.getY(i) * 65);
  b.add(ocean, M.sea, new THREE.Matrix4().makeTranslation(640, D0 - 0.35, 0));

  // Rolling Malaysian hills along the horizon (stop before port so port opens to the sea)
  for (let x = -20; x < 545; x += 26) {
    const r = 16 + ((x * 17) % 11);
    const sp = new THREE.SphereGeometry(r, 12, 8);
    sp.scale(1.6, 0.55, 1.0);
    b.add(sp, x % 52 === 0 ? M.hill : M.hillFar, new THREE.Matrix4().makeTranslation(x, D0 - 1.5, -42 - (x % 15)));
  }

  // ---- Zone 1: Hook Orchard Shed (x = 0) ----
  addShed(b, ZONES.hook + 0.5, -2.5, 6.0, 2.8, 3.6, M.planks, M.roofRed, M.wood);
  b.add(boxGeo(V(ZONES.hook - 0.6, D0 + 2.8, -0.7), V(ZONES.hook + 1.8, D0 + 3.65, -0.58)), M.signRaub);
  b.add(boxGeo(V(ZONES.hook - 0.2, D0, -0.2), V(ZONES.hook + 0.7, D0 + 0.85, 0.7)), M.crateRaub);
  b.add(boxGeo(V(ZONES.hook + 0.85, D0, -0.1), V(ZONES.hook + 1.75, D0 + 0.85, 0.8)), M.crateRaub);
  b.add(boxGeo(V(ZONES.hook + 0.3, D0 + 0.85, -0.15), V(ZONES.hook + 1.2, D0 + 1.7, 0.75)), M.crateFake);
  addDurianTree(b, ZONES.hook - 4.2, -5.5, 1.25, M.trunk, M.leafA, M.durian);
  addDurianTree(b, ZONES.hook + 4.8, -5.0, 1.15, M.trunk, M.leafB, M.durian);

  // ---- Zone 2: Cutaway Supply Chain Tunnel (x = 80) ----
  b.add(boxGeo(V(ZONES.tunnel - 8, D0, -2.5), V(ZONES.tunnel + 8, D0 + 0.1, 2.5), 2), M.cobble);
  addShed(b, ZONES.tunnel - 3.8, -4.5, 4.4, 2.5, 3.0, M.planks, M.roofGreen, M.wood);
  addShed(b, ZONES.tunnel + 3.8, -4.5, 4.4, 2.5, 3.0, M.brick, M.roofRed, M.wood);
  addDurianTree(b, ZONES.tunnel - 6.8, -6.5, 1.1, M.trunk, M.leafA, M.durian);
  addDurianTree(b, ZONES.tunnel + 6.5, -6.8, 1.15, M.trunk, M.leafB, M.durian);
  addFence(b, ZONES.tunnel - 6.2, ZONES.tunnel + 6.2, -2.55, M.wood);
  addDurianBasket(b, ZONES.tunnel - 2.6, 1.5, M.wood, M.durian);
  addDurianBasket(b, ZONES.tunnel + 2.8, 1.4, M.wood, M.durian);
  addTufts(b, ZONES.tunnel, 14, 2.7, 5.5, 18, M.leafA, M.leafB, M.flower, 101);

  // ---- Zone 3: Orchard Q&A (x = 160) & QR Tree (x = 163.5) ----
  addDurianTree(b, ZONES.orchard - 3.8, -4.2, 1.2, M.trunk, M.leafB, M.durian);
  addDurianTree(b, ZONES.orchard + 3.5, 0.0, 1.35, M.trunk, M.leafA, M.durian);
  // QR plaque mounted on the hero durian tree trunk facing camera (+z)
  b.add(boxGeo(V(ZONES.orchard + 3.5 - 0.36, D0 + 1.15, 0.32), V(ZONES.orchard + 3.5 + 0.36, D0 + 2.05, 0.44)), M.qr);
  addDurianTree(b, ZONES.orchard + 7.5, -5.0, 1.2, M.trunk, M.leafB, M.durian);
  addDurianTree(b, ZONES.orchard + 0.4, -6.5, 1.05, M.trunk, M.leafA, M.durian);
  addFence(b, ZONES.orchard - 5.0, ZONES.orchard + 6.5, -3.2, M.wood);
  addDurianBasket(b, ZONES.orchard - 2.2, 1.4, M.wood, M.durian);
  addTufts(b, ZONES.orchard + 1.5, 14, -2.8, 4.5, 22, M.leafA, M.leafB, M.flower, 202);

  // ---- Zone 4: Blockchain Vault (x = 240) ----
  b.add(boxGeo(V(ZONES.vault - 3.2, D0, -2.5), V(ZONES.vault + 3.2, D0 + 0.12, 2.5), 2), M.cobble);
  // Vault block
  b.add(boxGeo(V(ZONES.vault - 1.3, D0 + 0.12, -1.2), V(ZONES.vault + 1.3, D0 + 2.7, 0.8), 2), M.stone);
  b.add(boxGeo(V(ZONES.vault - 0.9, D0 + 0.3, 0.8), V(ZONES.vault + 0.9, D0 + 2.3, 0.98)), M.metalDark);
  // Vault door ring
  const vRing = new THREE.TorusGeometry(0.45, 0.09, 10, 24);
  b.add(vRing, M.metalLight, new THREE.Matrix4().makeTranslation(ZONES.vault, D0 + 1.35, 1.02));
  addDurianTree(b, ZONES.vault - 4.8, -5.0, 1.1, M.trunk, M.leafA, M.durian);
  addDurianTree(b, ZONES.vault + 4.8, -5.2, 1.15, M.trunk, M.leafB, M.durian);
  addBollard(b, ZONES.vault - 2.4, 2.1, M.metalDark, M.gold);
  addBollard(b, ZONES.vault + 2.4, 2.1, M.metalDark, M.gold);
  addTufts(b, ZONES.vault, 12, 2.6, 5.2, 16, M.leafA, M.leafB, M.flower, 303);

  // ---- Zone 5: Oil Palm Plantation (x = 320) ----
  for (const [px, pz, sc] of [
    [-4.0, -3.8, 1.1],
    [-1.2, -5.2, 1.2],
    [2.4, -3.2, 1.15],
    [5.2, -5.4, 1.05],
    [-2.8, 2.8, 0.95],
  ] as const) {
    addOilPalmTree(b, ZONES.palm + px, pz, sc, M.trunk, M.leafB, M.ffb);
  }
  b.add(boxGeo(V(ZONES.palm + 0.4, D0, 0.4), V(ZONES.palm + 1.4, D0 + 0.9, 1.4)), M.crateMspo);
  b.add(boxGeo(V(ZONES.palm + 1.5, D0, 0.6), V(ZONES.palm + 2.3, D0 + 0.75, 1.4)), M.crateMspo);
  addTufts(b, ZONES.palm, 12, -2.5, 4.8, 20, M.leafA, M.leafB, M.flower, 404);

  // ---- Zone 6: EUDR Brick Wall & Customs Gate (x = 345) ----
  b.add(boxGeo(V(ZONES.eudr - 9, D0, -1.0), V(ZONES.eudr - 1.6, D0 + 3.2, -0.2), 1.5), M.brick);
  b.add(boxGeo(V(ZONES.eudr + 1.6, D0, -1.0), V(ZONES.eudr + 9, D0 + 3.2, -0.2), 1.5), M.brick);
  b.add(boxGeo(V(ZONES.eudr - 1.8, D0, -1.1), V(ZONES.eudr - 1.3, D0 + 3.8, -0.1)), M.stone);
  b.add(boxGeo(V(ZONES.eudr + 1.3, D0, -1.1), V(ZONES.eudr + 1.8, D0 + 3.8, -0.1)), M.stone);
  b.add(boxGeo(V(ZONES.eudr - 2.0, D0 + 3.8, -1.2), V(ZONES.eudr + 2.0, D0 + 4.9, 0.0)), M.signEudr);
  b.add(boxGeo(V(ZONES.eudr - 5.0, D0, -0.2), V(ZONES.eudr + 5.0, D0 + 0.08, 3.0), 2), M.cobble);
  addOilPalmTree(b, ZONES.eudr - 5.5, -4.5, 1.1, M.trunk, M.leafA, M.ffb);
  addOilPalmTree(b, ZONES.eudr + 5.5, -4.5, 1.15, M.trunk, M.leafB, M.ffb);
  addBollard(b, ZONES.eudr - 2.8, 2.2, M.metalDark, M.shipRed);
  addBollard(b, ZONES.eudr + 2.8, 2.2, M.metalDark, M.shipRed);
  addTufts(b, ZONES.eudr, 12, 3.1, 5.5, 14, M.leafA, M.leafB, M.flower, 505);

  // ---- Zone 7: Satellite Golden Estate Hills (x = 410) ----
  for (const [hx, hz, sc] of [
    [-4.5, -4.5, 1.2],
    [0.0, -5.5, 1.3],
    [4.2, -4.0, 1.15],
    [-3.5, 0.5, 1.0],
    [3.5, 0.8, 1.0],
  ] as const) {
    addOilPalmTree(b, ZONES.sat + hx, hz, sc, M.trunk, M.leafB, M.ffb);
  }

  // ---- Zone 8: GeoSawit & e-MSPO Station (x = 445) ----
  b.add(boxGeo(V(ZONES.geo - 3.5, D0, -2.5), V(ZONES.geo + 3.5, D0 + 0.1, 2.5), 2), M.cobble);
  b.add(boxGeo(V(ZONES.geo - 0.5, D0 + 0.1, -0.8), V(ZONES.geo + 2.1, D0 + 2.6, -0.2)), M.metalDark);
  b.add(boxGeo(V(ZONES.geo - 0.35, D0 + 0.9, -0.2), V(ZONES.geo + 1.95, D0 + 2.45, -0.12)), M.radar);
  addOilPalmTree(b, ZONES.geo - 4.5, -5.0, 1.1, M.trunk, M.leafA, M.ffb);
  addOilPalmTree(b, ZONES.geo + 4.5, -5.2, 1.05, M.trunk, M.leafB, M.ffb);
  // Dish mast on top of GeoSawit station
  b.add(boxGeo(V(ZONES.geo + 0.72, D0 + 2.6, -0.6), V(ZONES.geo + 0.88, D0 + 3.25, -0.44)), M.metalLight);
  addTufts(b, ZONES.geo, 12, 2.6, 5.0, 16, M.leafA, M.leafB, M.flower, 606);

  // ---- Zone 9: Smallholder e-MSPO Certificate Pedestal (x = 475) ----
  b.add(boxGeo(V(ZONES.cert + 0.1, D0, -0.5), V(ZONES.cert + 1.3, D0 + 1.2, 0.5)), M.stone);
  b.add(boxGeo(V(ZONES.cert + 0.25, D0 + 1.2, -0.1), V(ZONES.cert + 1.15, D0 + 2.35, 0.1)), M.cert);
  addOilPalmTree(b, ZONES.cert - 4.0, -4.5, 1.1, M.trunk, M.leafB, M.ffb);
  addDurianTree(b, ZONES.cert + 4.2, -4.5, 1.15, M.trunk, M.leafA, M.durian);
  addFence(b, ZONES.cert - 3.5, ZONES.cert + 3.5, -2.8, M.wood);
  addTufts(b, ZONES.cert, 10, -2.4, 4.5, 16, M.leafA, M.leafB, M.flower, 707);

  // ---- Zone 10: Port X-Ray Inspection Arch (x = 530) ----
  b.add(boxGeo(V(ZONES.xray - 5.5, D0, -2.0), V(ZONES.xray + 5.5, D0 + 0.1, 3.0), 2), M.cobble);
  // Conveyor bed
  b.add(boxGeo(V(ZONES.xray - 4.2, D0 + 0.1, -0.55), V(ZONES.xray + 4.2, D0 + 0.65, 0.55)), M.metalDark);
  // X-ray arch
  b.add(boxGeo(V(ZONES.xray - 0.85, D0 + 0.65, -0.85), V(ZONES.xray - 0.45, D0 + 2.8, 0.85)), M.metalLight);
  b.add(boxGeo(V(ZONES.xray + 0.45, D0 + 0.65, -0.85), V(ZONES.xray + 0.85, D0 + 2.8, 0.85)), M.metalLight);
  b.add(boxGeo(V(ZONES.xray - 0.95, D0 + 2.8, -0.95), V(ZONES.xray + 0.95, D0 + 3.45, 0.95)), M.metalDark);

  // ---- Zone 11: Sunny Export Port & Cargo Ship on Real Water (x = 575) ----
  // Raised concrete/cobble harbor quay jutting out into the sea
  b.add(boxGeo(V(ZONES.port - 25, D0 - 0.45, -3.5), V(ZONES.port + 12, D0 + 0.16, 8.5), 2), M.stone);
  b.add(boxGeo(V(ZONES.port - 10, D0 + 0.16, -3.5), V(ZONES.port + 11, D0 + 0.22, 4.5), 2), M.cobble);
  // Harbor safety curb along the water edge (z = -3.5) & right quay edge (x = +12)
  b.add(boxGeo(V(ZONES.port - 12, D0 + 0.16, -3.65), V(ZONES.port + 12.1, D0 + 0.34, -3.35)), M.gold);
  b.add(boxGeo(V(ZONES.port + 11.8, D0 + 0.16, -3.5), V(ZONES.port + 12.1, D0 + 0.34, 8.5)), M.gold);
  // Wooden pier pilings & mooring bollards along the water
  const pm = new THREE.Matrix4();
  for (let px = ZONES.port - 10; px <= ZONES.port + 11; px += 3.5) {
    b.add(new THREE.CylinderGeometry(0.18, 0.2, 1.1, 8), M.wood, pm.makeTranslation(px, D0 - 0.1, -3.85));
    addBollard(b, px + 1.5, -3.1, M.metalDark, M.gold);
  }
  // Port sign
  b.add(boxGeo(V(ZONES.port - 1.8, D0 + 2.5, -2.8), V(ZONES.port + 1.8, D0 + 3.6, -2.6)), M.signPort);
  b.add(boxGeo(V(ZONES.port - 0.12, D0, -2.78), V(ZONES.port + 0.12, D0 + 2.5, -2.62)), M.metalDark);
  // Harbor gantry crane silhouette on the right quay
  b.add(boxGeo(V(ZONES.port + 6.2, D0 + 0.2, -3.2), V(ZONES.port + 6.65, D0 + 7.2, -2.75)), M.shipRed);
  b.add(boxGeo(V(ZONES.port + 8.6, D0 + 0.2, -3.2), V(ZONES.port + 9.05, D0 + 7.2, -2.75)), M.shipRed);
  b.add(boxGeo(V(ZONES.port + 5.6, D0 + 6.8, -8.5), V(ZONES.port + 9.4, D0 + 7.4, -1.8)), M.shipRed);
  // Stacked shipping containers on the quay (left & right)
  b.add(boxGeo(V(ZONES.port - 6.8, D0 + 0.22, -2.8), V(ZONES.port - 4.0, D0 + 1.7, -1.3)), M.contGreen);
  b.add(boxGeo(V(ZONES.port - 6.8, D0 + 1.7, -2.8), V(ZONES.port - 4.0, D0 + 3.15, -1.3)), M.gold);
  b.add(boxGeo(V(ZONES.port + 4.4, D0 + 0.22, -2.6), V(ZONES.port + 7.4, D0 + 1.7, -1.1)), M.roofBlue);
  // Cargo ship floating out in the harbor water (z = -24..-19.5) so open blue sea is clearly visible behind the quay
  b.add(boxGeo(V(ZONES.port - 7, D0 - 0.35, -24), V(ZONES.port + 11, D0 + 2.4, -19.5)), M.shipRed);
  b.add(boxGeo(V(ZONES.port + 6.5, D0 + 2.4, -23.5), V(ZONES.port + 10.0, D0 + 5.6, -20.0)), M.shipWhite);
  b.add(boxGeo(V(ZONES.port - 4.5, D0 + 2.4, -23.2), V(ZONES.port - 0.5, D0 + 4.0, -20.5)), M.crateRaub);
  b.add(boxGeo(V(ZONES.port - 0.2, D0 + 2.4, -23.2), V(ZONES.port + 3.8, D0 + 4.0, -20.5)), M.crateMspo);
  // Export crates on quay
  b.add(boxGeo(V(ZONES.port - 3.6, D0 + 0.22, 0.2), V(ZONES.port - 2.6, D0 + 1.15, 1.2)), M.crateRaub);
  b.add(boxGeo(V(ZONES.port - 2.4, D0 + 0.22, 0.2), V(ZONES.port - 1.4, D0 + 1.15, 1.2)), M.crateMspo);

  b.build(root);
}
