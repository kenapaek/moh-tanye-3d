// Static scenery and painted Malaysian props for Episode 2: "Kenapa Petrol RON95 Murah?"
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ZONES } from "./story";
import { ctex, grassHD, cobbleHD, stoneHD, beamHD, roofHD, brick, planksHD, water, rng } from "../tani/paint";
import { twoTone } from "../tani/shade";
import { V, lam, quad, boxGeo, Batch } from "../tani/build";

export { V, lam, quad, boxGeo, Batch };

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
    const s = 0.28 + r() * 0.25;
    const g = new THREE.ConeGeometry(s, s * 1.6, 5);
    g.translate(x, s * 0.8, z);
    B.add(g, i % 3 === 0 ? flowerMat : tuftMat);
  }
};

const addCar = (B: Batch, cx: number, cz: number, bodyCol: string, rotY = 0, scale = 1) => {
  const bodyM = lam(`car_${bodyCol}`, () => ({ color: bodyCol }));
  const glassM = lam("car_glass", () => ({ color: "#9fd6f5" }));
  const wheelM = lam("car_wheel", () => ({ color: "#262936" }));
  const hubM = lam("car_hub", () => ({ color: "#e5e7eb" }));
  const grp = new Batch();
  // Chassis
  addBox(grp, 0, 0.42, 0, 1.55, 0.52, 2.9, bodyM);
  // Cabin
  addBox(grp, 0, 0.88, -0.1, 1.32, 0.48, 1.55, bodyM);
  // Windshield & windows
  addBox(grp, 0, 0.90, -0.1, 1.35, 0.34, 1.35, glassM);
  // Wheels
  for (const wx of [-0.76, 0.76]) {
    for (const wz of [-0.9, 0.9]) {
      const wg = new THREE.CylinderGeometry(0.28, 0.28, 0.18, 12);
      wg.rotateZ(Math.PI / 2);
      wg.translate(wx, 0.28, wz);
      grp.add(wg, wheelM);
      const hg = new THREE.CylinderGeometry(0.14, 0.14, 0.20, 8);
      hg.rotateZ(Math.PI / 2);
      hg.translate(wx, 0.28, wz);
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
  const mTeal = lam("teal", () => ({ color: "#0d9488" }));
  const mYellow = lam("yellow", () => ({ color: "#facc15" }));
  const mOrange = lam("orange", () => ({ color: "#f97316" }));
  const mRed = lam("red", () => ({ color: "#ef4444" }));
  const mGreen = lam("green", () => ({ color: "#22c55e" }));
  const mBlue = lam("blue", () => ({ color: "#2563eb" }));
  const mDark = lam("dark", () => ({ color: "#1e293b" }));
  const mGold = lam("gold", () => ({ color: "#fbbf24" }));
  const mTrunk = lam("trunk", () => ({ color: "#8d6242" }));
  const mLeaf = lam("leaf", () => ({ color: "#34a853" }));
  const mTuft = lam("tuft", () => ({ color: "#52b748" }));
  const mFlower = lam("flower", () => ({ color: "#ff7aa2" }));
  const mWater = lam("water", () => ({ map: water(), color: "#26a6d1" }));

  // ============================================================================
  // ZONE 1: PUMP (z = 0) — Malaysian Petrol Station + Regional Price Comparison
  // ============================================================================
  {
    const z = ZONES.pump[2];
    addBox(B_ground, 0, -0.25, z, 36, 0.5, 34, mGrass);
    addBox(B_ground, 0, 0.01, z + 1, 14, 0.06, 12, mAsphalt);
    // Road stripes
    for (let sx = -4; sx <= 4; sx += 2) {
      addBox(B_ground, sx, 0.05, z + 5.2, 1.0, 0.02, 0.18, mRoadLine);
    }

    // Petrol Station Canopy
    addBox(B, 0, 3.8, z - 1.5, 8.6, 0.55, 4.8, mTeal);
    addBox(B, 0, 4.12, z - 1.5, 8.8, 0.16, 5.0, mYellow);
    for (const px of [-3.3, 3.3]) {
      addBox(B, px, 1.9, z - 1.5, 0.42, 3.8, 0.42, mWhite);
    }

    // Two RON95 Pumps
    for (const px of [-1.45, 1.45]) {
      addBox(B, px, 0.95, z - 1.5, 0.72, 1.85, 0.55, mYellow);
      addBox(B, px, 1.35, z - 1.2, 0.58, 0.52, 0.08, mDark);
      addBox(B, px, 0.2, z - 1.5, 1.1, 0.25, 0.95, mStone);
    }

    // Price Signboard: Malaysia RM1.99 vs Thailand ~RM5 vs SG ~RM9
    const priceSign = signTex("petrol_price_comp", 512, 320, "#0f172a", "#fde047", (g) => {
      g.fillStyle = "#fde047";
      g.font = "900 34px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText("HARGA RON95 SELITER", 256, 58);

      const rows = [
        { flag: "🇲🇾 MALAYSIA", val: "RM 1.99", col: "#4ade80" },
        { flag: "🇹🇭 THAILAND", val: "~RM 5.00", col: "#fbbf24" },
        { flag: "🇸🇬 SINGAPURA", val: "~RM 9.00", col: "#f87171" },
      ];
      rows.forEach((r, idx) => {
        const y = 115 + idx * 64;
        g.fillStyle = "rgba(255,255,255,0.08)";
        g.fillRect(36, y - 34, 440, 50);
        g.textAlign = "left";
        g.fillStyle = "#ffffff";
        g.font = "800 28px system-ui, sans-serif";
        g.fillText(r.flag, 54, y);
        g.textAlign = "right";
        g.fillStyle = r.col;
        g.font = "900 32px system-ui, sans-serif";
        g.fillText(r.val, 456, y);
      });
    });
    const mPriceSign = lam("priceSign", () => ({ map: priceSign }));
    addBox(B, 0, 2.65, z - 3.9, 4.0, 2.3, 0.18, mDark);
    B.add(quad(V(-1.92, 1.55, z - 3.80), V(1.92, 1.55, z - 3.80), V(1.92, 3.75, z - 3.80), V(-1.92, 3.75, z - 3.80)), mPriceSign);

    // Cartoon hatchback parked at pump
    root.add(addCar(B, -2.35, z + 0.5, "#38bdf8", Math.PI * 0.46, 0.95));
    addPalm(B, -6.2, z - 5.5, 4.6, mTrunk, mLeaf);
    addPalm(B, 6.4, z - 5.0, 4.9, mTrunk, mLeaf);
    addFoliageRing(B, 0, z, 8.5, 7.5, 101, mTuft, mFlower);
  }

  // ============================================================================
  // ZONE 2: RIG & OCEAN (z = -58) — Grass stops before shoreline, open ocean!
  // ============================================================================
  const tankerExport = new THREE.Group();
  const tankerImport = new THREE.Group();
  {
    const z = ZONES.rig[2];
    // Foreground coastal quay grass stops at z + 2.0
    addBox(B_ground, 0, -0.25, z + 9.0, 36, 0.5, 14, mGrass);
    // Stone quay wall at shoreline
    addBox(B_ground, 0, 0.25, z + 2.1, 24, 0.65, 1.4, mCobble);
    // Open ocean water from z + 1.5 backward to z - 26!
    addBox(B_ground, 0, -0.28, z - 12.0, 56, 0.2, 28, mWater);

    // Offshore Oil Rig (Pelantar Minyak) at z - 8.5
    const rz = z - 8.5;
    for (const lx of [-1.8, 1.8]) {
      for (const lz of [rz - 1.4, rz + 1.4]) {
        addCyl(B, lx, 1.2, lz, 0.22, 0.28, 3.2, mOrange, 8);
      }
    }
    // Main rig deck
    addBox(B, 0, 2.7, rz, 4.8, 0.45, 3.8, mYellow);
    addBox(B, -1.2, 3.4, rz, 1.6, 1.1, 2.2, mTeal);
    // Derrick tower
    const derG = new THREE.ConeGeometry(0.85, 3.4, 4);
    derG.rotateY(Math.PI / 4);
    derG.translate(1.1, 4.6, rz);
    B.add(derG, mRed);
    // Helipad
    addCyl(B, -2.9, 2.95, rz + 0.5, 1.0, 1.0, 0.14, mDark, 12);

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

    // Build two animated tanker ships on water
    const makeTanker = (col: string, label: string) => {
      const g = new THREE.Group();
      const b = new Batch();
      const hullM = lam(`hull_${col}`, () => ({ color: col }));
      addBox(b, 0, 0.35, 0, 3.2, 0.7, 1.3, hullM);
      addBox(b, -1.0, 0.95, 0, 0.85, 0.65, 1.0, mWhite);
      addCyl(b, 0.4, 0.85, 0, 0.32, 0.32, 0.5, mGold, 10);
      addCyl(b, 1.05, 0.85, 0, 0.32, 0.32, 0.5, mGold, 10);
      const tTex = signTex(`ship_${label}`, 256, 96, "#0f172a", "#fde047", (ctx) => {
        ctx.fillStyle = "#ffffff";
        ctx.font = "900 28px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(label, 128, 58);
      });
      b.add(quad(V(-1.1, 0.12, 0.67), V(1.1, 0.12, 0.67), V(1.1, 0.72, 0.67), V(-1.1, 0.72, 0.67)), lam(`shipSign_${label}`, () => ({ map: tTex })));
      b.build(g, true);
      return g;
    };
    tankerExport.add(makeTanker("#dc2626", "EKSPORT TAPIS"));
    tankerExport.position.set(-2.4, -0.05, z - 2.6);
    root.add(tankerExport);

    tankerImport.add(makeTanker("#2563eb", "IMPORT MENTAH"));
    tankerImport.position.set(2.4, -0.05, z - 4.2);
    root.add(tankerImport);

    addPalm(B, -5.8, z + 4.8, 4.4, mTrunk, mLeaf);
    addPalm(B, 5.8, z + 5.2, 4.7, mTrunk, mLeaf);
    addFoliageRing(B, 0, z + 5.5, 7.5, 3.5, 202, mTuft, mFlower);
  }

  // ============================================================================
  // ZONE 3: APM DIAL & REFINERY (z = -118)
  // ============================================================================
  const apmNeedle = new THREE.Group();
  {
    const z = ZONES.apm[2];
    addBox(B_ground, 0, -0.25, z, 36, 0.5, 34, mGrass);
    addBox(B_ground, 0, 0.02, z, 12, 0.08, 10, mCobble);

    // Giant APM Dial Pedestal
    addBox(B, 0, 0.45, z - 1.5, 4.2, 0.9, 1.4, mStone);
    const dialTex = signTex("apm_dial", 512, 512, "#fffbeb", "#0f172a", (g) => {
      g.fillStyle = "#0f172a";
      g.font = "900 38px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText("FORMULA APM", 256, 76);

      // Arc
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

    // Animated dial needle
    const nb = new Batch();
    addBox(nb, 0, 0.55, 0, 0.14, 1.15, 0.08, mRed);
    addCyl(nb, 0, 0, 0, 0.18, 0.18, 0.12, mDark, 12);
    nb.build(apmNeedle, true);
    apmNeedle.position.set(0, 2.32, z - 1.32);
    root.add(apmNeedle);

    // Oil barrels beside dial
    for (const bx of [-2.8, -2.2, 2.5]) {
      addCyl(B, bx, 0.55, z - 0.5, 0.36, 0.36, 1.1, mBlue, 12);
    }
    addFoliageRing(B, 0, z, 8.0, 6.5, 303, mTuft, mFlower);
  }

  // ============================================================================
  // ZONE 4: KOPITIAM ANALOGY (z = -176)
  // ============================================================================
  const kopiStamp = new THREE.Group();
  {
    const z = ZONES.kopitiam[2];
    addBox(B_ground, 0, -0.25, z, 36, 0.5, 34, mGrass);
    addBox(B_ground, 0, 0.02, z, 11, 0.08, 9, mCobble);

    // Kopitiam wooden counter & pitched roof
    addBox(B, 0, 0.6, z - 1.4, 4.4, 1.2, 1.4, mPlanks);
    addBox(B, 0, 1.25, z - 1.4, 4.7, 0.14, 1.7, mWhite);
    for (const px of [-2.0, 2.0]) {
      addBox(B, px, 2.4, z - 2.0, 0.22, 3.6, 0.22, mBeam);
    }
    addBox(B, 0, 4.15, z - 1.5, 5.2, 0.35, 2.4, mRoofRed);

    // Giant Kopi Mug on counter
    addCyl(B, -0.9, 1.78, z - 1.2, 0.42, 0.35, 0.92, mWhite, 14);
    addCyl(B, -0.9, 2.22, z - 1.2, 0.38, 0.38, 0.06, mTrunk, 14);

    // Kopitiam Signboard
    const kSign = signTex("kopi_sign", 448, 160, "#fffbeb", "#b45309", (g) => {
      g.fillStyle = "#b45309";
      g.font = "900 32px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText("KEDAI KOPI: HARGA RM4.00", 224, 65);
      g.fillStyle = "#15803d";
      g.font = "900 28px system-ui, sans-serif";
      g.fillText("RAKYAT BAYAR RM1.99", 224, 115);
    });
    B.add(quad(V(-1.9, 2.6, z - 1.95), V(1.9, 2.6, z - 1.95), V(1.9, 3.85, z - 1.95), V(-1.9, 3.85, z - 1.95)), lam("kopiSign", () => ({ map: kSign })));

    // Animated Subsidy Stamp ("SUBSIDI KERAJAAN")
    const sb = new Batch();
    addBox(sb, 0, 0, 0, 2.1, 0.55, 0.7, mGold);
    addCyl(sb, 0, 0.7, 0, 0.22, 0.26, 0.95, mRed, 10);
    const stTex = signTex("stamp_tex", 256, 96, "#16a34a", "#fde047", (g) => {
      g.fillStyle = "#ffffff";
      g.font = "900 24px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText("SUBSIDI KERAJAAN", 128, 58);
    });
    sb.add(quad(V(-0.98, -0.22, 0.36), V(0.98, -0.22, 0.36), V(0.98, 0.22, 0.36), V(-0.98, 0.22, 0.36)), lam("stampTex", () => ({ map: stTex })));
    sb.build(kopiStamp, true);
    kopiStamp.position.set(0.85, 2.4, z - 1.1);
    root.add(kopiStamp);

    addFoliageRing(B, 0, z, 7.8, 6.2, 404, mTuft, mFlower);
  }

  // ============================================================================
  // ZONE 5: RM40 BILION TREASURY VAULT (z = -234)
  // ============================================================================
  let vaultGlow: THREE.Mesh;
  {
    const z = ZONES.vault[2];
    addBox(B_ground, 0, -0.25, z, 36, 0.5, 34, mGrass);
    addBox(B_ground, 0, 0.02, z, 14, 0.08, 12, mStone);

    // Treasury building facade
    addBox(B, 0, 2.2, z - 2.4, 6.4, 4.4, 2.2, mStone);
    addBox(B, 0, 4.6, z - 2.4, 7.0, 0.45, 2.6, mTeal);
    for (const cx of [-2.4, -0.9, 0.9, 2.4]) {
      addCyl(B, cx, 2.2, z - 1.15, 0.24, 0.28, 4.2, mWhite, 10);
    }

    // Giant Gold Coin Stacks
    for (const [sx, sh] of [
      [-2.2, 1.4],
      [-1.3, 2.1],
      [1.3, 2.4],
      [2.2, 1.7],
    ]) {
      addCyl(B, sx, sh / 2, z + 0.1, 0.45, 0.45, sh, mGold, 14);
    }

    // RM40 BILION Monument Sign
    const vSign = signTex("vault_sign", 448, 192, "#0f172a", "#fbbf24", (g) => {
      g.fillStyle = "#fbbf24";
      g.font = "900 44px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText("~RM40 BILION", 224, 84);
      g.fillStyle = "#ffffff";
      g.font = "800 26px system-ui, sans-serif";
      g.fillText("BIL SUBSIDI SETAHUN", 224, 138);
    });
    B.add(quad(V(-2.0, 1.8, z - 1.22), V(2.0, 1.8, z - 1.22), V(2.0, 3.6, z - 1.22), V(-2.0, 3.6, z - 1.22)), lam("vaultSign", () => ({ map: vSign })));

    vaultGlow = new THREE.Mesh(
      new THREE.TorusGeometry(1.1, 0.12, 10, 24),
      new THREE.MeshBasicMaterial({ color: "#fbbf24" })
    );
    vaultGlow.position.set(0, 2.7, z - 1.2);
    root.add(vaultGlow);

    addFoliageRing(B, 0, z, 8.8, 7.0, 505, mTuft, mFlower);
  }

  // ============================================================================
  // ZONE 6: BORDER & BLANKET SUBSIDY LEAK (z = -292)
  // ============================================================================
  const leakDrops: THREE.Mesh[] = [];
  {
    const z = ZONES.border[2];
    addBox(B_ground, 0, -0.25, z, 36, 0.5, 34, mGrass);
    addBox(B_ground, 0, 0.02, z, 14, 0.08, 10, mAsphalt);

    // Border booth & barrier
    addBox(B, -2.5, 1.3, z - 1.6, 1.8, 2.6, 1.8, mBrick);
    addBox(B, -2.5, 2.75, z - 1.6, 2.2, 0.35, 2.2, mRed);
    addBox(B, 0.4, 1.15, z - 1.6, 3.6, 0.16, 0.16, mRed);

    // Overhead leaky yellow fuel pipe
    addCyl(B, 0, 2.6, z - 0.6, 0.28, 0.28, 6.2, mYellow, 10);
    const pipeG = new THREE.CylinderGeometry(0.28, 0.28, 6.2, 10);
    pipeG.rotateZ(Math.PI / 2);
    pipeG.translate(0, 2.75, z - 0.4);
    B.add(pipeG, mYellow);

    // Foreign SUV parked under leak
    root.add(addCar(B, 1.5, z + 0.3, "#64748b", -Math.PI * 0.44, 1.05));

    const lSign = signTex("leak_sign", 400, 128, "#7f1d1d", "#fca5a5", (g) => {
      g.fillStyle = "#ffffff";
      g.font = "900 30px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText("KETIRISAN SUBSIDI PUKAL", 200, 76);
    });
    B.add(quad(V(-1.7, 3.1, z - 0.4), V(1.7, 3.1, z - 0.4), V(1.7, 4.15, z - 0.4), V(-1.7, 4.15, z - 0.4)), lam("leakSign", () => ({ map: lSign })));

    // Animated fuel leak drops
    for (let i = 0; i < 4; i++) {
      const drop = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 10, 10),
        lam("dropMat", () => ({ color: "#facc15" }))
      );
      drop.position.set(-0.6 + i * 0.7, 2.5 - i * 0.4, z - 0.4);
      root.add(drop);
      leakDrops.push(drop);
    }

    addFoliageRing(B, 0, z, 8.2, 6.8, 606, mTuft, mFlower);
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

    // Sleek BUDI95 Pump
    addBox(B, -1.2, 1.25, z - 1.0, 1.1, 2.5, 0.7, mTeal);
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
    B.add(quad(V(-1.7, 1.25, z - 0.63), V(-0.7, 1.25, z - 0.63), V(-0.7, 2.15, z - 0.63), V(-1.7, 2.15, z - 0.63)), lam("budiTex", () => ({ map: budiTex })));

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
    addBox(B, 1.25, 1.8, z - 1.2, 1.25, 3.2, 0.7, mDark);
    const qSign = signTex("quota_sign", 256, 128, "#0f172a", "#38bdf8", (g) => {
      g.fillStyle = "#38bdf8";
      g.font = "900 34px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText("300 LITER", 128, 56);
      g.fillStyle = "#ffffff";
      g.font = "800 24px system-ui, sans-serif";
      g.fillText("KUOTA SEBULAN", 128, 98);
    });
    B.add(quad(V(0.65, 2.75, z - 0.83), V(1.85, 2.75, z - 0.83), V(1.85, 3.35, z - 0.83), V(0.65, 3.35, z - 0.83)), lam("qSign", () => ({ map: qSign })));

    quotaFill = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 2.1, 0.16),
      lam("qFill", () => ({ color: "#22c55e" }))
    );
    quotaFill.position.set(1.25, 1.45, z - 0.82);
    root.add(quotaFill);

    addPalm(B, -5.5, z - 4.0, 4.6, mTrunk, mLeaf);
    addPalm(B, 5.5, z - 4.0, 4.8, mTrunk, mLeaf);
    addFoliageRing(B, 0, z, 8.2, 6.8, 707, mTuft, mFlower);
  }

  // ============================================================================
  // ZONE 8: HIGHWAY & RAKYAT SAVINGS PAYOFF (z = -408)
  // ============================================================================
  let savingsPipe: THREE.Mesh;
  {
    const z = ZONES.highway[2];
    addBox(B_ground, 0, -0.25, z, 40, 0.5, 36, mGrass);
    addBox(B_ground, 0, 0.02, z + 1.2, 16, 0.08, 6.5, mAsphalt);
    for (let sx = -6; sx <= 6; sx += 2.2) {
      addBox(B_ground, sx, 0.05, z + 1.2, 1.1, 0.02, 0.16, mRoadLine);
    }

    // Public benefit buildings: Klinik & Sekolah / Bas Awam
    addBox(B, -2.5, 1.4, z - 2.2, 2.8, 2.8, 2.0, mWhite);
    addBox(B, -2.5, 2.95, z - 2.2, 3.1, 0.35, 2.3, mTeal);
    addBox(B, 2.5, 1.5, z - 2.2, 2.8, 3.0, 2.0, mYellow);
    addBox(B, 2.5, 3.15, z - 2.2, 3.1, 0.35, 2.3, mRoofRed);

    // Public Bus
    addBox(B, 1.9, 0.85, z + 1.2, 3.4, 1.4, 1.35, mGreen);
    addBox(B, 1.9, 1.05, z + 1.2, 3.44, 0.55, 1.2, lam("busGlass", () => ({ color: "#bae6fd" })));

    const sSign = signTex("save_sign", 448, 160, "#064e3b", "#4ade80", (g) => {
      g.fillStyle = "#4ade80";
      g.font = "900 32px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText("JIMAT RM2.5B - RM4B", 224, 66);
      g.fillStyle = "#ffffff";
      g.font = "800 24px system-ui, sans-serif";
      g.fillText("DISALURKAN KEPADA RAKYAT", 224, 114);
    });
    B.add(quad(V(-2.0, 2.1, z - 0.8), V(2.0, 2.1, z - 0.8), V(2.0, 3.4, z - 0.8), V(-2.0, 3.4, z - 0.8)), lam("saveSign", () => ({ map: sSign })));

    savingsPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 5.4, 12),
      lam("savePipe", () => ({ color: "#22c55e" }))
    );
    savingsPipe.rotation.z = Math.PI / 2;
    savingsPipe.position.set(0, 1.55, z - 0.9);
    root.add(savingsPipe);

    addPalm(B, -6.5, z - 4.5, 5.0, mTrunk, mLeaf);
    addPalm(B, 6.5, z - 4.5, 5.2, mTrunk, mLeaf);
    addFoliageRing(B, 0, z, 9.0, 7.5, 808, mTuft, mFlower);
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
