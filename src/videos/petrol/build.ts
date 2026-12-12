// Static scenery and multi-part stylized 3D props for Episode 2: "Kenapa Petrol RON95 Murah?"
import * as THREE from "three";
import { ZONES } from "./story";
import { ctex, grassHD, cobbleHD, stoneHD, beamHD, roofHD, brick, planksHD, water, rng } from "../tani/paint";
import { twoTone } from "../tani/shade";
import { V, lam, quad, boxGeo, Batch } from "../tani/build";

export { V, lam, quad, boxGeo, Batch };

const phongCache = new Map<string, THREE.MeshPhongMaterial>();
const phong = (key: string, fn: () => THREE.MeshPhongMaterialParameters) => {
  let m = phongCache.get(key);
  if (!m) {
    m = twoTone(new THREE.MeshPhongMaterial({ shininess: 46, specular: "#fff7ed", ...fn() }));
    phongCache.set(key, m);
  }
  return m;
};

// Helper to paint crisp high-contrast Malaysian signage
export const signTex = (
  key: string,
  w: number,
  h: number,
  bg: string,
  border: string,
  draw: (g: CanvasRenderingContext2D) => void
) =>
  ctex(key, w, h, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = border;
    g.lineWidth = Math.max(8, Math.round(w * 0.025));
    g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth);
    g.strokeStyle = "#241726";
    g.lineWidth = 4;
    g.strokeRect(10, 10, w - 20, h - 20);
    draw(g);
  });

const addBox = (B: Batch, cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, mat: THREE.Material) => {
  const g = boxGeo(V(cx - sx / 2, cy - sy / 2, cz - sz / 2), V(cx + sx / 2, cy + sy / 2, cz + sz / 2), 0, true);
  B.add(g, mat);
};

const addCyl = (B: Batch, cx: number, cy: number, cz: number, rt: number, rb: number, h: number, mat: THREE.Material, seg = 12) => {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg);
  g.translate(cx, cy, cz);
  B.add(g, mat);
};

const addPalm = (B: Batch, x: number, z: number, h: number, trunkMat: THREE.Material, leafMat: THREE.Material) => {
  addCyl(B, x, h / 2, z, 0.13, 0.22, h, trunkMat, 8);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const g = new THREE.ConeGeometry(0.45, 1.8, 5);
    g.rotateZ(Math.PI / 2.4);
    g.rotateY(ang);
    g.translate(x + Math.cos(ang) * 0.75, h - 0.1, z + Math.sin(ang) * 0.75);
    B.add(g, leafMat);
  }
};

const addFoliageRing = (B: Batch, cx: number, cz: number, rx: number, rz: number, seed: number, tuftMat: THREE.Material, flowerMat: THREE.Material) => {
  const r = rng(seed);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + r() * 0.2;
    const x = cx + Math.cos(a) * (rx + (r() - 0.5) * 1.4);
    const z = cz + Math.sin(a) * (rz + (r() - 0.5) * 1.4);
    const s = 0.26 + r() * 0.22;
    const g = new THREE.ConeGeometry(s, s * 1.5, 5);
    g.translate(x, s * 0.75, z);
    B.add(g, i % 3 === 0 ? flowerMat : tuftMat);
  }
};

// Stylized extruded hatchback/sedan car (sloped hood, raked windshield, headlights, taillights, rounded wheels)
const addCar = (cx: number, cz: number, bodyCol: string, rotY = 0, scale = 1) => {
  const bodyM = phong(`car_${bodyCol}`, () => ({ color: bodyCol }));
  const glassM = phong("car_glass", () => ({ color: "#7dd3fc", shininess: 90 }));
  const wheelM = lam("car_wheel", () => ({ color: "#1e293b" }));
  const hubM = phong("car_hub", () => ({ color: "#e2e8f0" }));
  const bumperM = lam("car_bumper", () => ({ color: "#334155" }));
  const headM = new THREE.MeshBasicMaterial({ color: "#fef08a" });
  const tailM = new THREE.MeshBasicMaterial({ color: "#ef4444" });

  const grp = new Batch();

  // Extruded side profile along Z (then rotated so +Z is front)
  const sh = new THREE.Shape();
  sh.moveTo(-1.42, 0.22);
  sh.lineTo(1.42, 0.22);
  sh.lineTo(1.46, 0.48);
  sh.lineTo(1.32, 0.64);
  sh.lineTo(0.72, 0.72); // sloped hood
  sh.lineTo(0.36, 1.18); // raked windshield
  sh.lineTo(-0.78, 1.18); // roof
  sh.lineTo(-1.26, 0.76); // rear hatch
  sh.lineTo(-1.45, 0.54);
  sh.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(sh, {
    depth: 1.38,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  bodyGeo.translate(0, 0, -0.69);
  bodyGeo.rotateY(-Math.PI / 2); // now length is along Z (+Z = front)
  grp.add(bodyGeo, bodyM);

  // Tinted windshield + rear + side windows
  const winSh = new THREE.Shape();
  winSh.moveTo(-1.08, 0.76);
  winSh.lineTo(0.62, 0.75);
  winSh.lineTo(0.32, 1.11);
  winSh.lineTo(-0.74, 1.11);
  winSh.closePath();
  const winGeo = new THREE.ExtrudeGeometry(winSh, { depth: 1.44, bevelEnabled: false });
  winGeo.translate(0, 0, -0.72);
  winGeo.rotateY(-Math.PI / 2);
  grp.add(winGeo, glassM);

  // Front & rear bumpers + grille
  addBox(grp, 0, 0.24, 1.44, 1.42, 0.16, 0.14, bumperM);
  addBox(grp, 0, 0.24, -1.44, 1.42, 0.16, 0.14, bumperM);
  addBox(grp, 0, 0.42, 1.48, 0.72, 0.16, 0.06, bumperM);

  // Glowing headlights & taillights
  for (const lx of [-0.5, 0.5]) {
    addBox(grp, lx, 0.50, 1.46, 0.28, 0.14, 0.08, headM);
    addBox(grp, lx, 0.52, -1.46, 0.28, 0.14, 0.08, tailM);
  }

  // Wheels + hubcaps
  for (const wx of [-0.74, 0.74]) {
    for (const wz of [-0.88, 0.88]) {
      const wg = new THREE.CylinderGeometry(0.30, 0.30, 0.20, 16);
      wg.rotateZ(Math.PI / 2);
      wg.translate(wx, 0.30, wz);
      grp.add(wg, wheelM);
      const hg = new THREE.CylinderGeometry(0.15, 0.15, 0.23, 12);
      hg.rotateZ(Math.PI / 2);
      hg.translate(wx, 0.30, wz);
      grp.add(hg, hubM);
    }
  }

  const m = new THREE.Matrix4().makeRotationY(rotY).scale(new THREE.Vector3(scale, scale, scale));
  m.setPosition(cx, 0, cz);
  const tmp = new THREE.Group();
  grp.build(tmp, true);
  tmp.applyMatrix4(m);
  return tmp;
};

// Detailed petrol pump with plinth, canopy header, recessed screen, and curved TubeGeometry hose + nozzle
const addFuelPump = (
  B: Batch,
  x: number,
  z: number,
  bodyMat: THREE.Material,
  trimMat: THREE.Material,
  darkMat: THREE.Material,
  stoneMat: THREE.Material,
  hoseMat: THREE.Material,
  screenMat?: THREE.Material
) => {
  addBox(B, x, 0.14, z, 1.15, 0.28, 0.95, stoneMat); // plinth
  addBox(B, x, 1.05, z, 0.76, 1.62, 0.52, bodyMat); // main column
  addBox(B, x, 1.94, z, 0.88, 0.22, 0.62, trimMat); // top cap
  addBox(B, x, 1.40, z + 0.26, 0.56, 0.52, 0.06, screenMat ?? darkMat); // display face

  // Curved fuel hose on right side
  const curve = new THREE.CatmullRomCurve3([
    V(x + 0.39, 1.45, z + 0.05),
    V(x + 0.62, 1.05, z + 0.15),
    V(x + 0.58, 0.52, z + 0.12),
    V(x + 0.42, 0.95, z + 0.02),
  ]);
  B.add(new THREE.TubeGeometry(curve, 14, 0.045, 8, false), hoseMat);
  // Nozzle handle
  addBox(B, x + 0.42, 1.06, z + 0.02, 0.10, 0.24, 0.12, darkMat);
};

// Stylized rounded-nose Malaysian public bus
const addBus = (B: Batch, cx: number, cz: number, bodyCol: string, rotY = 0) => {
  const bodyM = phong(`bus_${bodyCol}`, () => ({ color: bodyCol }));
  const glassM = phong("bus_glass", () => ({ color: "#bae6fd", shininess: 90 }));
  const wheelM = lam("bus_wheel", () => ({ color: "#1e293b" }));
  const hubM = phong("bus_hub", () => ({ color: "#e2e8f0" }));
  const whiteM = lam("bus_white", () => ({ color: "#f8fafc" }));
  const headM = new THREE.MeshBasicMaterial({ color: "#fef08a" });

  const sh = new THREE.Shape();
  sh.moveTo(-1.8, 0.28);
  sh.lineTo(1.72, 0.28);
  sh.quadraticCurveTo(1.92, 0.32, 1.92, 0.60);
  sh.lineTo(1.80, 1.52);
  sh.quadraticCurveTo(1.75, 1.72, 1.45, 1.72);
  sh.lineTo(-1.62, 1.72);
  sh.quadraticCurveTo(-1.85, 1.70, -1.85, 1.45);
  sh.closePath();

  const grp = new Batch();
  const bodyGeo = new THREE.ExtrudeGeometry(sh, { depth: 1.32, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 2 });
  bodyGeo.translate(0, 0, -0.66);
  grp.add(bodyGeo, bodyM);

  // Side windows strip + roof AC unit + white stripe
  addBox(grp, 0.05, 1.24, 0, 3.25, 0.48, 1.40, glassM);
  addBox(grp, -0.1, 1.82, 0, 1.6, 0.16, 0.85, whiteM);
  addBox(grp, 0, 0.72, 0, 3.55, 0.12, 1.42, whiteM);
  for (const lz of [-0.42, 0.42]) addBox(grp, 1.90, 0.52, lz, 0.08, 0.14, 0.22, headM);

  for (const wx of [-1.05, 1.05]) {
    for (const wz of [-0.68, 0.68]) {
      const wg = new THREE.CylinderGeometry(0.32, 0.32, 0.18, 14);
      wg.rotateX(Math.PI / 2);
      wg.translate(wx, 0.32, wz);
      grp.add(wg, wheelM);
      const hg = new THREE.CylinderGeometry(0.16, 0.16, 0.20, 10);
      hg.rotateX(Math.PI / 2);
      hg.translate(wx, 0.32, wz);
      grp.add(hg, hubM);
    }
  }

  const tmp = new THREE.Group();
  grp.build(tmp, true);
  tmp.rotation.y = rotY;
  tmp.position.set(cx, 0, cz);
  return tmp;
};

export type PetrolDynamicRefs = {
  tankerExport: THREE.Group;
  tankerImport: THREE.Group;
  apmNeedle: THREE.Group;
  kopiStamp: THREE.Group;
  vaultGlow: THREE.Mesh;
  leakDrops: THREE.Mesh[];
  mykadCard: THREE.Group;
  quotaFill: THREE.Mesh;
  savingsPipe: THREE.Mesh;
};

export const buildPetrolWorld = (root: THREE.Object3D): PetrolDynamicRefs => {
  const B = new Batch();
  const B_ground = new Batch();

  const mGrass = lam("grass", () => ({ map: grassHD() }));
  const mAsphalt = lam("asphalt", () => ({ color: "#444c5c" }));
  const mRoadLine = lam("roadLine", () => ({ color: "#fde047" }));
  const mWhite = lam("white", () => ({ color: "#f8fafc" }));
  const mCobble = lam("cobble", () => ({ map: cobbleHD() }));
  const mStone = lam("stone", () => ({ map: stoneHD() }));
  const mBeam = lam("beam", () => ({ map: beamHD() }));
  const mPlanks = lam("planks", () => ({ map: planksHD() }));
  const mBrick = lam("brick", () => ({ map: brick() }));
  const mRoofRed = lam("roofRed", () => ({ map: roofHD("#d9534f") }));
  const mTeal = phong("teal", () => ({ color: "#0d9488" }));
  const mYellow = phong("yellow", () => ({ color: "#facc15" }));
  const mOrange = phong("orange", () => ({ color: "#f97316" }));
  const mRed = phong("red", () => ({ color: "#ef4444" }));
  const mGreen = phong("green", () => ({ color: "#22c55e" }));
  const mBlue = phong("blue", () => ({ color: "#2563eb" }));
  const mDark = lam("dark", () => ({ color: "#1e293b" }));
  const mGold = phong("gold", () => ({ color: "#fbbf24", shininess: 70 }));
  const mTrunk = lam("trunk", () => ({ color: "#8d6242" }));
  const mLeaf = lam("leaf", () => ({ color: "#34a853" }));
  const mTuft = lam("tuft", () => ({ color: "#52b748" }));
  const mFlower = lam("flower", () => ({ color: "#ff7aa2" }));
  const mWater = phong("water", () => ({ map: water(), color: "#26a6d1", shininess: 75 }));
  const mFlame = new THREE.MeshBasicMaterial({ color: "#fb923c" });

  // ============================================================================
  // ZONE 1: PUMP (z = 0) — Malaysian Petrol Station + Regional Price Comparison
  // ============================================================================
  {
    const z = ZONES.pump[2];
    addBox(B_ground, 0, -0.25, z, 36, 0.5, 34, mGrass);
    addBox(B_ground, 0, 0.01, z + 1, 14, 0.06, 12, mAsphalt);
    for (let sx = -4; sx <= 4; sx += 2) {
      addBox(B_ground, sx, 0.05, z + 5.2, 1.0, 0.02, 0.18, mRoadLine);
    }

    // Petrol Station Canopy
    addBox(B, 0, 3.8, z - 1.5, 8.6, 0.55, 4.8, mTeal);
    addBox(B, 0, 4.12, z - 1.5, 8.8, 0.16, 5.0, mYellow);
    for (const px of [-3.3, 3.3]) {
      addBox(B, px, 1.9, z - 1.5, 0.42, 3.8, 0.42, mWhite);
    }

    // Two detailed RON95 Pumps with curved hoses & nozzles
    for (const px of [-1.55, 1.55]) {
      addFuelPump(B, px, z - 1.5, mYellow, mTeal, mDark, mStone, mDark);
    }

    // Price Signboard: Malaysia RM1.99 vs Thailand ~RM5 vs SG ~RM9
    const priceSign = signTex("petrol_price_comp", 560, 320, "#0f172a", "#fde047", (g) => {
      g.fillStyle = "#fde047";
      g.font = "900 34px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText("HARGA RON95 SELITER", 280, 58);

      const rows = [
        { flag: "🇲🇾 MALAYSIA", val: "RM 1.99", col: "#4ade80" },
        { flag: "🇹🇭 THAILAND", val: "~RM 5.00", col: "#fbbf24" },
        { flag: "🇸🇬 SINGAPURA", val: "~RM 9.00", col: "#f87171" },
      ];
      rows.forEach((r, idx) => {
        const y = 115 + idx * 64;
        g.fillStyle = "rgba(255,255,255,0.08)";
        g.fillRect(34, y - 34, 492, 50);
        g.textAlign = "left";
        g.fillStyle = "#ffffff";
        g.font = "800 26px system-ui, sans-serif";
        g.fillText(r.flag, 50, y);
        g.textAlign = "right";
        g.fillStyle = r.col;
        g.font = "900 30px system-ui, sans-serif";
        g.fillText(r.val, 508, y);
      });
    });
    const mPriceSign = lam("priceSign", () => ({ map: priceSign }));
    addBox(B, 0, 2.65, z - 3.9, 4.1, 2.3, 0.18, mDark);
    B.add(quad(V(-1.98, 1.55, z - 3.80), V(1.98, 1.55, z - 3.80), V(1.98, 3.75, z - 3.80), V(-1.98, 3.75, z - 3.80)), mPriceSign);

    // Stylized hatchback parked at pump
    root.add(addCar(-2.55, z + 0.65, "#38bdf8", Math.PI * 0.45, 0.92));
    addPalm(B, -6.2, z - 5.5, 4.6, mTrunk, mLeaf);
    addPalm(B, 6.4, z - 5.0, 4.9, mTrunk, mLeaf);
    addFoliageRing(B, 0, z, 9.2, 8.2, 101, mTuft, mFlower);
  }

  // ============================================================================
  // ZONE 2: RIG & OCEAN (z = -58) — Grass stops before shoreline, open ocean!
  // ============================================================================
  const tankerExport = new THREE.Group();
  const tankerImport = new THREE.Group();
  {
    const z = ZONES.rig[2];
    addBox(B_ground, 0, -0.25, z + 9.0, 36, 0.5, 14, mGrass);
    addBox(B_ground, 0, 0.25, z + 2.1, 24, 0.65, 1.4, mCobble);
    addBox(B_ground, 0, -0.28, z - 12.0, 56, 0.2, 28, mWater);

    // Offshore Oil Rig (Pelantar Minyak) with X-bracing, railings, helipad & flare
    const rz = z - 8.5;
    for (const lx of [-1.8, 1.8]) {
      for (const lz of [rz - 1.4, rz + 1.4]) {
        addCyl(B, lx, 1.2, lz, 0.22, 0.28, 3.2, mOrange, 10);
      }
    }
    // Cross-brace trusses between front legs
    for (const ang of [0.68, -0.68]) {
      const strut = new THREE.CylinderGeometry(0.08, 0.08, 4.2, 6);
      strut.rotateZ(ang);
      strut.translate(0, 1.35, rz + 1.4);
      B.add(strut, mOrange);
    }
    // Main rig deck & safety rails
    addBox(B, 0, 2.7, rz, 5.0, 0.45, 3.8, mYellow);
    addBox(B, 0, 3.12, rz + 1.85, 4.9, 0.08, 0.08, mWhite);
    addBox(B, -1.2, 3.4, rz, 1.6, 1.1, 2.2, mTeal);
    // Derrick lattice tower + flare stack
    const derG = new THREE.ConeGeometry(0.85, 3.4, 4);
    derG.rotateY(Math.PI / 4);
    derG.translate(1.1, 4.6, rz);
    B.add(derG, mRed);
    addCyl(B, 2.3, 4.1, rz - 0.6, 0.09, 0.13, 2.6, mDark, 8);
    const fl = new THREE.ConeGeometry(0.24, 0.6, 8);
    fl.translate(2.3, 5.55, rz - 0.6);
    B.add(fl, mFlame);
    // Helipad with white H
    addCyl(B, -3.0, 2.95, rz + 0.5, 1.05, 1.05, 0.14, mDark, 16);
    addBox(B, -3.22, 3.04, rz + 0.5, 0.12, 0.03, 0.72, mWhite);
    addBox(B, -2.78, 3.04, rz + 0.5, 0.12, 0.03, 0.72, mWhite);
    addBox(B, -3.0, 3.04, rz + 0.5, 0.44, 0.03, 0.12, mWhite);

    // Rig Signboard
    const rigSign = signTex("rig_sign", 384, 160, "#0f172a", "#f97316", (g) => {
      g.fillStyle = "#fde047";
      g.font = "900 32px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText("PELANTAR MINYAK", 192, 66);
      g.fillStyle = "#ffffff";
      g.font = "700 24px system-ui, sans-serif";
      g.fillText("TAPIS (EKSPORT) vs IMPORT", 192, 114);
    });
    const mRigSign = lam("rigSign", () => ({ map: rigSign }));
    B.add(quad(V(-1.7, 3.2, rz + 1.92), V(1.7, 3.2, rz + 1.92), V(1.7, 4.5, rz + 1.92), V(-1.7, 4.5, rz + 1.92)), mRigSign);

    // Pointed-hull Tanker Ships with wheelhouse bridge, funnel, cargo tanks, and foam wake
    const makeTanker = (col: string, label: string, dir = 1) => {
      const g = new THREE.Group();
      const b = new Batch();
      const hullM = phong(`hull_${col}`, () => ({ color: col }));
      const wakeM = lam("wake", () => ({ color: "#e0f2fe" }));

      // Extruded pointed-bow boat hull (top-down 2D shape extruded vertically)
      const hSh = new THREE.Shape();
      hSh.moveTo(-1.45, -0.58);
      hSh.lineTo(0.85, -0.62);
      hSh.quadraticCurveTo(1.55, -0.45, 1.85, 0);
      hSh.quadraticCurveTo(1.55, 0.45, 0.85, 0.62);
      hSh.lineTo(-1.45, 0.58);
      hSh.quadraticCurveTo(-1.62, 0, -1.45, -0.58);
      const hullGeo = new THREE.ExtrudeGeometry(hSh, {
        depth: 0.58,
        bevelEnabled: true,
        bevelThickness: 0.08,
        bevelSize: 0.06,
        bevelSegments: 2,
      });
      hullGeo.rotateX(-Math.PI / 2);
      hullGeo.translate(0, 0.02, 0);
      b.add(hullGeo, hullM);

      // Deck rim & white water wake
      addBox(b, -0.1, 0.66, 0, 2.3, 0.08, 1.05, mDark);
      addBox(b, 0.1, 0.02, 0, 3.3, 0.04, 1.38, wakeM);

      // Stepped white bridge + dark windows + funnel
      addBox(b, -0.95, 1.02, 0, 0.80, 0.65, 0.92, mWhite);
      addBox(b, -0.82, 1.15, 0, 0.84, 0.18, 0.96, mDark);
      addCyl(b, -1.18, 1.52, 0, 0.14, 0.18, 0.45, mRed, 10);
      addCyl(b, -1.18, 1.75, 0, 0.15, 0.15, 0.09, mDark, 10);

      // Horizontal cylindrical oil tanks + pipe manifold
      for (const tx of [0.15, 0.82]) {
        const tank = new THREE.CylinderGeometry(0.28, 0.28, 0.82, 12);
        tank.rotateX(Math.PI / 2);
        tank.translate(tx, 0.88, 0);
        b.add(tank, mGold);
      }
      const pipe = new THREE.CylinderGeometry(0.06, 0.06, 1.25, 8);
      pipe.rotateZ(Math.PI / 2);
      pipe.translate(0.45, 1.14, 0);
      b.add(pipe, mWhite);

      const tTex = signTex(`ship_${label}`, 280, 96, "#0f172a", "#fde047", (ctx) => {
        ctx.fillStyle = "#ffffff";
        ctx.font = "900 28px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(label, 140, 58);
      });
      b.add(quad(V(-1.05, 0.14, 0.68), V(1.05, 0.14, 0.68), V(1.05, 0.72, 0.68), V(-1.05, 0.72, 0.68)), lam(`shipSign_${label}`, () => ({ map: tTex })));
      b.build(g, true);
      if (dir < 0) g.scale.x = 1; // keep signage readable
      return g;
    };
    tankerExport.add(makeTanker("#dc2626", "EKSPORT TAPIS", 1));
    tankerExport.position.set(-1.55, -0.05, z - 2.6);
    root.add(tankerExport);

    tankerImport.add(makeTanker("#2563eb", "IMPORT MENTAH", -1));
    tankerImport.position.set(1.55, -0.05, z - 4.2);
    root.add(tankerImport);

    addPalm(B, -5.8, z + 4.8, 4.4, mTrunk, mLeaf);
    addPalm(B, 5.8, z + 5.2, 4.7, mTrunk, mLeaf);
    // (No foliage ring in Zone 2 so no green cones float on the quay or water!)
  }

  // ============================================================================
  // ZONE 3: APM DIAL & REFINERY (z = -118)
  // ============================================================================
  const apmNeedle = new THREE.Group();
  {
    const z = ZONES.apm[2];
    addBox(B_ground, 0, -0.25, z, 36, 0.5, 34, mGrass);
    addBox(B_ground, 0, 0.02, z, 12, 0.08, 10, mCobble);

    addBox(B, 0, 0.45, z - 1.5, 4.2, 0.9, 1.4, mStone);
    const dialTex = signTex("apm_dial", 512, 512, "#fffbeb", "#0f172a", (g) => {
      g.fillStyle = "#0f172a";
      g.font = "900 38px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText("FORMULA APM", 256, 76);

      g.lineWidth = 28;
      g.strokeStyle = "#22c55e";
      g.beginPath();
      g.arc(256, 300, 145, Math.PI, Math.PI * 1.35);
      g.stroke();
      g.strokeStyle = "#facc15";
      g.beginPath();
      g.arc(256, 300, 145, Math.PI * 1.35, Math.PI * 1.7);
      g.stroke();
      g.strokeStyle = "#ef4444";
      g.beginPath();
      g.arc(256, 300, 145, Math.PI * 1.7, Math.PI * 2.0);
      g.stroke();

      g.fillStyle = "#16a34a";
      g.font = "900 28px system-ui, sans-serif";
      g.fillText("RM1.99", 105, 355);
      g.fillStyle = "#dc2626";
      g.fillText("RM3.80 - RM4.50", 355, 355);
      g.fillStyle = "#334155";
      g.font = "800 24px system-ui, sans-serif";
      g.fillText("HARGA PASARAN SEBENAR", 256, 445);
    });
    addBox(B, 0, 2.65, z - 1.6, 3.6, 3.4, 0.4, mDark);
    B.add(quad(V(-1.7, 1.0, z - 1.39), V(1.7, 1.0, z - 1.39), V(1.7, 4.3, z - 1.39), V(-1.7, 4.3, z - 1.39)), lam("apmDial", () => ({ map: dialTex })));

    const nb = new Batch();
    addBox(nb, 0, 0.55, 0, 0.14, 1.15, 0.08, mRed);
    addCyl(nb, 0, 0, 0, 0.18, 0.18, 0.12, mDark, 12);
    nb.build(apmNeedle, true);
    apmNeedle.position.set(0, 2.32, z - 1.32);
    root.add(apmNeedle);

    for (const bx of [-2.8, -2.2, 2.5]) {
      addCyl(B, bx, 0.55, z - 0.5, 0.36, 0.36, 1.1, mBlue, 12);
    }
    addFoliageRing(B, 0, z, 8.5, 7.0, 303, mTuft, mFlower);
  }

  // ============================================================================
  // ZONE 4: KOPITIAM ANALOGY (z = -176)
  // ============================================================================
  const kopiStamp = new THREE.Group();
  {
    const z = ZONES.kopitiam[2];
    addBox(B_ground, 0, -0.25, z, 36, 0.5, 34, mGrass);
    addBox(B_ground, 0, 0.02, z, 11, 0.08, 9, mCobble);

    addBox(B, 0, 0.6, z - 1.4, 4.4, 1.2, 1.4, mPlanks);
    addBox(B, 0, 1.25, z - 1.4, 4.7, 0.14, 1.7, mWhite);
    for (const px of [-2.0, 2.0]) {
      addBox(B, px, 2.4, z - 2.0, 0.22, 3.6, 0.22, mBeam);
    }
    addBox(B, 0, 4.15, z - 1.5, 5.2, 0.35, 2.4, mRoofRed);

    // LatheGeometry Kopitiam Cup + Saucer + Torus Handle
    const cupPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.32, 0.0),
      new THREE.Vector2(0.36, 0.22),
      new THREE.Vector2(0.45, 0.88),
      new THREE.Vector2(0.42, 0.90),
      new THREE.Vector2(0.39, 0.86),
      new THREE.Vector2(0.0, 0.72),
    ];
    const cupGeo = new THREE.LatheGeometry(cupPts, 18);
    cupGeo.translate(-0.95, 1.38, z - 1.15);
    B.add(cupGeo, mWhite);
    addCyl(B, -0.95, 1.35, z - 1.15, 0.56, 0.42, 0.08, mWhite, 18); // saucer
    addCyl(B, -0.95, 2.15, z - 1.15, 0.39, 0.39, 0.05, mTrunk, 16); // kopi
    const handle = new THREE.TorusGeometry(0.24, 0.06, 8, 14, Math.PI);
    handle.rotateZ(-Math.PI / 2);
    handle.translate(-1.38, 1.82, z - 1.15);
    B.add(handle, mWhite);

    // Kopitiam Signboard (sized cleanly so text never clips or overlaps stamp)
    const kSign = signTex("kopi_sign", 448, 160, "#fffbeb", "#b45309", (g) => {
      g.fillStyle = "#b45309";
      g.font = "900 30px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText("KEDAI KOPI: RM4.00", 224, 65);
      g.fillStyle = "#15803d";
      g.font = "900 28px system-ui, sans-serif";
      g.fillText("RAKYAT BAYAR RM1.99", 224, 115);
    });
    B.add(quad(V(-1.65, 2.7, z - 1.95), V(1.65, 2.7, z - 1.95), V(1.65, 3.85, z - 1.95), V(-1.65, 3.85, z - 1.95)), lam("kopiSign", () => ({ map: kSign })));

    // Animated Subsidy Stamp ("SUBSIDI KERAJAAN")
    const sb = new Batch();
    addBox(sb, 0, 0, 0, 2.0, 0.52, 0.65, mGold);
    addCyl(sb, 0, 0.66, 0, 0.22, 0.26, 0.90, mRed, 10);
    const stTex = signTex("stamp_tex", 256, 96, "#16a34a", "#fde047", (g) => {
      g.fillStyle = "#ffffff";
      g.font = "900 24px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText("SUBSIDI KERAJAAN", 128, 58);
    });
    sb.add(quad(V(-0.94, -0.21, 0.34), V(0.94, -0.21, 0.34), V(0.94, 0.21, 0.34), V(-0.94, 0.21, 0.34)), lam("stampTex", () => ({ map: stTex })));
    sb.build(kopiStamp, true);
    kopiStamp.position.set(0.85, 2.4, z - 1.1);
    root.add(kopiStamp);

    addFoliageRing(B, 0, z, 8.2, 6.8, 404, mTuft, mFlower);
  }

  // ============================================================================
  // ZONE 5: RM40 BILION TREASURY VAULT (z = -234)
  // ============================================================================
  let vaultGlow: THREE.Mesh;
  {
    const z = ZONES.vault[2];
    addBox(B_ground, 0, -0.25, z, 36, 0.5, 34, mGrass);
    addBox(B_ground, 0, 0.02, z, 14, 0.08, 12, mStone);

    addBox(B, 0, 2.4, z - 2.6, 6.8, 4.8, 2.2, mStone);
    addBox(B, 0, 5.0, z - 2.6, 7.4, 0.45, 2.6, mTeal);
    // Spread pillars outward so ~RM40 BILION sign is never blocked
    for (const cx of [-2.8, -1.65, 1.65, 2.8]) {
      addCyl(B, cx, 2.4, z - 1.35, 0.24, 0.28, 4.6, mWhite, 12);
    }

    for (const [sx, sh] of [
      [-2.55, 1.3],
      [-1.75, 1.85],
      [1.75, 2.1],
      [2.55, 1.5],
    ]) {
      addCyl(B, sx, sh / 2, z + 0.05, 0.40, 0.40, sh, mGold, 16);
    }

    // Raised ~RM40 BILION sign cleanly centered between inner pillars
    const vSign = signTex("vault_sign", 448, 192, "#0f172a", "#fbbf24", (g) => {
      g.fillStyle = "#fbbf24";
      g.font = "900 44px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText("~RM40 BILION", 224, 84);
      g.fillStyle = "#ffffff";
      g.font = "800 26px system-ui, sans-serif";
      g.fillText("BIL SUBSIDI SETAHUN", 224, 138);
    });
    B.add(quad(V(-1.75, 2.45, z - 1.22), V(1.75, 2.45, z - 1.22), V(1.75, 4.05, z - 1.22), V(-1.75, 4.05, z - 1.22)), lam("vaultSign", () => ({ map: vSign })));

    vaultGlow = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.12, 10, 24),
      new THREE.MeshBasicMaterial({ color: "#fbbf24" })
    );
    vaultGlow.position.set(0, 3.25, z - 1.28);
    root.add(vaultGlow);

    addFoliageRing(B, 0, z, 9.2, 7.6, 505, mTuft, mFlower);
  }

  // ============================================================================
  // ZONE 6: BORDER & BLANKET SUBSIDY LEAK (z = -292)
  // ============================================================================
  const leakDrops: THREE.Mesh[] = [];
  {
    const z = ZONES.border[2];
    addBox(B_ground, 0, -0.25, z, 36, 0.5, 34, mGrass);
    addBox(B_ground, 0, 0.02, z, 14, 0.08, 10, mAsphalt);

    addBox(B, -2.5, 1.3, z - 1.6, 1.8, 2.6, 1.8, mBrick);
    addBox(B, -2.5, 2.75, z - 1.6, 2.2, 0.35, 2.2, mRed);
    addBox(B, 0.4, 1.15, z - 1.6, 3.6, 0.16, 0.16, mRed);

    addCyl(B, 0, 2.6, z - 0.6, 0.28, 0.28, 6.2, mYellow, 10);
    const pipeG = new THREE.CylinderGeometry(0.28, 0.28, 6.2, 10);
    pipeG.rotateZ(Math.PI / 2);
    pipeG.translate(0, 2.75, z - 0.4);
    B.add(pipeG, mYellow);

    // Stylized SUV/sedan parked under leak
    root.add(addCar(1.45, z + 0.35, "#64748b", -Math.PI * 0.44, 1.0));

    const lSign = signTex("leak_sign", 400, 128, "#7f1d1d", "#fca5a5", (g) => {
      g.fillStyle = "#ffffff";
      g.font = "900 28px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText("KETIRISAN SUBSIDI PUKAL", 200, 74);
    });
    B.add(quad(V(-1.55, 3.1, z - 0.4), V(1.55, 3.1, z - 0.4), V(1.55, 4.10, z - 0.4), V(-1.55, 4.10, z - 0.4)), lam("leakSign", () => ({ map: lSign })));

    for (let i = 0; i < 4; i++) {
      const drop = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 10, 10),
        phong("dropMat", () => ({ color: "#facc15" }))
      );
      drop.position.set(-0.6 + i * 0.7, 2.5 - i * 0.4, z - 0.4);
      root.add(drop);
      leakDrops.push(drop);
    }

    addFoliageRing(B, 0, z, 8.8, 7.2, 606, mTuft, mFlower);
  }

  // ============================================================================
  // ZONE 7: BUDI95 & 300 LITER QUOTA (z = -350)
  // ============================================================================
  const mykadCard = new THREE.Group();
  let quotaFill: THREE.Mesh;
  {
    const z = ZONES.budi[2];
    addBox(B_ground, 0, -0.25, z, 36, 0.5, 34, mGrass);
    addBox(B_ground, 0, 0.02, z, 14, 0.08, 12, mAsphalt);

    // Detailed BUDI95 Pump with hose + nozzle
    const budiTex = signTex("budi_screen", 320, 220, "#0f172a", "#4ade80", (g) => {
      g.fillStyle = "#fde047";
      g.font = "900 34px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText("BUDI95", 160, 58);
      g.fillStyle = "#4ade80";
      g.font = "900 44px system-ui, sans-serif";
      g.fillText("RM1.99 / L", 160, 122);
      g.fillStyle = "#ffffff";
      g.font = "800 24px system-ui, sans-serif";
      g.fillText("SAHKAN MYKAD", 160, 178);
    });
    addBox(B, -1.25, 0.14, z - 1.0, 1.35, 0.28, 0.95, mStone);
    addBox(B, -1.25, 1.25, z - 1.0, 1.1, 2.2, 0.7, mTeal);
    addBox(B, -1.25, 2.44, z - 1.0, 1.22, 0.22, 0.80, mYellow);
    B.add(quad(V(-1.72, 1.25, z - 0.63), V(-0.78, 1.25, z - 0.63), V(-0.78, 2.15, z - 0.63), V(-1.72, 2.15, z - 0.63)), lam("budiTex", () => ({ map: budiTex })));
    const budiCurve = new THREE.CatmullRomCurve3([
      V(-1.82, 1.65, z - 0.95),
      V(-2.05, 1.15, z - 0.85),
      V(-2.02, 0.55, z - 0.88),
      V(-1.84, 1.05, z - 0.98),
    ]);
    B.add(new THREE.TubeGeometry(budiCurve, 14, 0.045, 8, false), mDark);

    // Animated MyKad Card
    const mb = new Batch();
    const mkTex = signTex("mykad_tex", 256, 160, "#1d4ed8", "#fde047", (g) => {
      g.fillStyle = "#fde047";
      g.fillRect(24, 52, 46, 36);
      g.fillStyle = "#ffffff";
      g.font = "900 28px system-ui, sans-serif";
      g.textAlign = "left";
      g.fillText("MyKad", 88, 78);
      g.font = "700 20px system-ui, sans-serif";
      g.fillText("WARGANEGARA", 24, 126);
    });
    mb.add(boxGeo(V(-0.55, -0.35, -0.04), V(0.55, 0.35, 0.04), 0, true), lam("mkCard", () => ({ map: mkTex })));
    mb.build(mykadCard, true);
    mykadCard.position.set(-0.35, 1.55, z - 0.25);
    root.add(mykadCard);

    // 300 Liter / Bulan Quota Gauge Tower (right side)
    addBox(B, 1.3, 1.8, z - 1.2, 1.25, 3.2, 0.7, mDark);
    const qSign = signTex("quota_sign", 256, 128, "#0f172a", "#38bdf8", (g) => {
      g.fillStyle = "#38bdf8";
      g.font = "900 34px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText("300 LITER", 128, 56);
      g.fillStyle = "#ffffff";
      g.font = "800 24px system-ui, sans-serif";
      g.fillText("KUOTA SEBULAN", 128, 98);
    });
    B.add(quad(V(0.70, 2.75, z - 0.83), V(1.90, 2.75, z - 0.83), V(1.90, 3.35, z - 0.83), V(0.70, 3.35, z - 0.83)), lam("qSign", () => ({ map: qSign })));

    quotaFill = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 2.1, 0.16),
      phong("qFill", () => ({ color: "#22c55e" }))
    );
    quotaFill.position.set(1.3, 1.45, z - 0.82);
    root.add(quotaFill);

    addPalm(B, -5.5, z - 4.0, 4.6, mTrunk, mLeaf);
    addPalm(B, 5.5, z - 4.0, 4.8, mTrunk, mLeaf);
    addFoliageRing(B, 0, z, 8.8, 7.2, 707, mTuft, mFlower);
  }

  // ============================================================================
  // ZONE 8: HIGHWAY & RAKYAT SAVINGS PAYOFF (z = -408)
  // ============================================================================
  let savingsPipe: THREE.Mesh;
  {
    const z = ZONES.highway[2];
    addBox(B_ground, 0, -0.25, z, 40, 0.5, 36, mGrass);
    addBox(B_ground, 0, 0.02, z - 0.6, 16, 0.08, 4.2, mAsphalt);
    for (let sx = -6; sx <= 6; sx += 2.2) {
      addBox(B_ground, sx, 0.05, z - 0.6, 1.1, 0.02, 0.16, mRoadLine);
    }

    // Public benefit buildings: Klinik & Sekolah (pushed back so foreground characters are unblocked)
    addBox(B, -2.5, 1.4, z - 3.2, 2.8, 2.8, 2.0, mWhite);
    addBox(B, -2.5, 2.95, z - 3.2, 3.1, 0.35, 2.3, mTeal);
    addBox(B, 2.5, 1.5, z - 3.2, 2.8, 3.0, 2.0, mYellow);
    addBox(B, 2.5, 3.15, z - 3.2, 3.1, 0.35, 2.3, mRoofRed);

    // Stylized Public Bus parked on road BEHIND the characters (never hiding anyone!)
    root.add(addBus(B, 2.4, z - 0.9, "#22c55e", Math.PI));

    const sSign = signTex("save_sign", 448, 160, "#064e3b", "#4ade80", (g) => {
      g.fillStyle = "#4ade80";
      g.font = "900 32px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText("JIMAT RM2.5B - RM4B", 224, 66);
      g.fillStyle = "#ffffff";
      g.font = "800 24px system-ui, sans-serif";
      g.fillText("DISALURKAN KEPADA RAKYAT", 224, 114);
    });
    B.add(quad(V(-1.75, 2.3, z - 1.6), V(1.75, 2.3, z - 1.6), V(1.75, 3.5, z - 1.6), V(-1.75, 3.5, z - 1.6)), lam("saveSign", () => ({ map: sSign })));

    savingsPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 5.4, 12),
      phong("savePipe", () => ({ color: "#22c55e" }))
    );
    savingsPipe.rotation.z = Math.PI / 2;
    savingsPipe.position.set(0, 1.65, z - 1.7);
    root.add(savingsPipe);

    addPalm(B, -6.5, z - 5.2, 5.0, mTrunk, mLeaf);
    addPalm(B, 6.5, z - 5.2, 5.2, mTrunk, mLeaf);
    addFoliageRing(B, 0, z, 9.8, 8.2, 808, mTuft, mFlower);
  }

  B_ground.build(root, false);
  B.build(root, true);

  return {
    tankerExport,
    tankerImport,
    apmNeedle,
    kopiStamp,
    vaultGlow,
    leakDrops,
    mykadCard,
    quotaFill,
    savingsPipe,
  };
};
