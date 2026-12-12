// Episode 2 3D World: sky, clouds, sun disc/halo, lights, painted zones, dynamic props & cast.
import * as THREE from "three";
import { buildPetrolWorld, PetrolDynamicRefs, V } from "./build";
import { ctex, cloudHD } from "../tani/paint";
import { LIGHTS, LOOK, LightPreset } from "../tani/lights";
import { TONE, CHAR, untone } from "../tani/shade";
import { NOINK } from "../tani/ink";
import { Pool, Actor, Fx } from "../tani/cast";
import { stagePetrol } from "./cast";
import {
  FPS,
  SHOTS,
  ZONES,
  KOPI_STAMP_T,
  LEAK_X_T,
  MYKAD_TAP_T,
  SAVE_SEAL_T,
  camAt,
  clamp01,
  smooth,
  ShotDef,
} from "./story";

const discTex = () =>
  ctex("sunDisc", 128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  });

const haloTex = () =>
  ctex("sunHalo", 256, 256, (g) => {
    const im = g.createImageData(256, 256);
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const u = Math.hypot(x - 127.5, y - 127.5) / 128;
        const a =
          (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) *
          (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
        const i = (y * 256 + x) * 4;
        im.data[i] = im.data[i + 1] = im.data[i + 2] = 255;
        im.data[i + 3] = Math.round(255 * Math.min(1, a));
      }
    }
    g.putImageData(im, 0, 0);
  });

export class PetrolWorld {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight;
  private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh;
  private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite;
  private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private dyn: PetrolDynamicRefs;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4();
  private v = new THREE.Vector3();
  private sph = new THREE.Sphere();

  constructor() {
    const R = this.root;

    this.skyMat = new THREE.ShaderMaterial({
      uniforms: {
        c0: { value: new THREE.Color() },
        c1: { value: new THREE.Color() },
        c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() },
        c4: { value: new THREE.Color() },
        e: { value: new THREE.Vector4() },
      },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 24, 12), this.skyMat);
    this.sky.renderOrder = -1;
    this.sky.frustumCulled = false;
    this.sky.layers.set(NOINK);
    R.add(this.sky);

    this.sunDisc = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false })
    );
    this.sunHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTex(),
        color: new THREE.Color(1, 1, 1),
        fog: false,
        depthWrite: false,
        depthTest: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
      })
    );
    this.sunDisc.renderOrder = -0.5;
    this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) {
      m.frustumCulled = false;
      m.layers.set(NOINK);
      R.add(m);
    }

    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    R.add(this.hemi, this.sun, this.sun.target);

    this.cloudMaps = {
      day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)),
      golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)),
    };
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({
          map: this.cloudMaps.day[i % 4],
          color: new THREE.Color(1.1, 1.1, 1.1),
          transparent: true,
          depthWrite: false,
          fog: false,
        })
      );
      const w = 120 + (i % 4) * 32;
      m.position.set(((i % 5) - 2) * 85, 105 + (i % 3) * 32, -480 - (i % 3) * 70);
      m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m);
      R.add(m);
    }

    this.dyn = buildPetrolWorld(R);
  }

  private actor(i: number) {
    while (this.actors.length <= i) this.actors.push(new Actor(this.root));
    return this.actors[i];
  }
  private fx(i: number) {
    while (this.fxs.length <= i) this.fxs.push(new Fx(this.root));
    return this.fxs[i];
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let dir = this.sunCache.get(id);
    if (!dir) {
      const c = camAt(id, s.a);
      const fw = V(c.look[0] - c.pos[0], 0, c.look[2] - c.pos[2]).normalize();
      const rt = V(-fw.z, 0, fw.x);
      const az = THREE.MathUtils.degToRad(s.sunAz ?? L.az);
      const el = THREE.MathUtils.degToRad(s.sunEl ?? L.el);
      dir = fw
        .clone()
        .multiplyScalar(-Math.cos(az) * Math.cos(el))
        .addScaledVector(rt, Math.sin(az) * Math.cos(el))
        .add(V(0, Math.sin(el), 0))
        .normalize();
      this.sunCache.set(id, dir);
    }
    return dir;
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS;
    const s = SHOTS[id - 1];
    const L = LIGHTS[s.light];

    const c = camAt(id, f);
    cam.position.set(...c.pos);
    cam.up.set(0, 1, 0);
    cam.lookAt(...c.look);
    cam.fov = c.fov;
    cam.near = 0.2;
    cam.far = 1500;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const focus = V(...c.look);
    const dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);

    const K = LOOK[s.light];
    const sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky);
    this.hemi.groundColor.set(L.ground);
    this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol);
    this.sun.intensity = L.sunI;

    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220);
    this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr;
    sc.right = Rr;
    sc.top = Rr;
    sc.bottom = -Rr;
    sc.near = 20;
    sc.far = 480;
    sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias;
    this.sun.shadow.normalBias = L.normalBias * (Rr / 12);

    TONE.uLitCol.value.set(...L.lit);
    if (s.light === "day") {
      TONE.uShadeCol.value.set(0.18, 0.22, 0.44);
      TONE.uTerm.value = 0.11;
      TONE.uSat.value = 1.36;
    } else {
      TONE.uShadeCol.value.set(0.16, 0.14, 0.36);
      TONE.uTerm.value = 0.08;
      TONE.uSat.value = 1.34;
    }
    TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert;
    TONE.uSideK.value = L.sideK;
    TONE.uBounce.value.set(...K.bounce);
    CHAR.uCharTint.value.set(...L.charTint);
    CHAR.uCharShade.value = L.charShade;
    CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad;
    CHAR.uSideTint.value.set(...L.sideTint);

    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color);
    this.fog.near = L.fogNear;
    this.fog.far = L.fogFar;
    scene.fog = this.fog;

    const sunPos = cam.position.clone().addScaledVector(sunDir, 900);
    this.sunDisc.position.copy(sunPos);
    this.sunHalo.position.copy(sunPos);
    const showSun = s.light === "golden";
    this.sunDisc.visible = showSun;
    this.sunHalo.visible = showSun;
    this.sunDisc.scale.set(55, 55, 1);
    this.sunHalo.scale.set(320, 320, 1);
    this.clouds.forEach((m, i) => {
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
      m.position.z = cam.position.z - 420 - (i % 3) * 75;
    });

    // ---- Dynamic Prop Animations ----
    // Tankers bobbing and gliding on ocean water
    const rigZ = ZONES.rig[2];
    this.dyn.tankerExport.position.set(-1.65 + Math.sin(t * 0.4) * 0.35, -0.04 + Math.sin(t * 2.1) * 0.08, rigZ - 2.6);
    this.dyn.tankerExport.rotation.z = Math.sin(t * 1.7) * 0.04;
    this.dyn.tankerImport.position.set(1.65 - Math.sin(t * 0.35) * 0.35, -0.04 + Math.cos(t * 1.9) * 0.08, rigZ - 4.2);
    this.dyn.tankerImport.rotation.z = Math.cos(t * 1.6) * 0.04;

    // APM Dial needle sweeping from RM1.99 to RM4.50
    const apmU = smooth(clamp01((t - 29.0) / 5.5));
    this.dyn.apmNeedle.rotation.z = THREE.MathUtils.lerp(1.15, -1.15, apmU) + Math.sin(t * 5) * 0.04;

    // Kopitiam Subsidy Stamp slamming down at KOPI_STAMP_T
    const stampU = smooth(clamp01((t - KOPI_STAMP_T + 0.35) / 0.35));
    this.dyn.kopiStamp.position.y = THREE.MathUtils.lerp(3.15, 1.55, stampU);

    // RM40B Vault pulsing halo
    const pulse = 1 + 0.12 * Math.sin(t * 4.5);
    this.dyn.vaultGlow.scale.set(pulse, pulse, 1);

    // Border leak drops falling
    const leakStopped = t >= LEAK_X_T;
    this.dyn.leakDrops.forEach((drop, idx) => {
      drop.visible = !leakStopped;
      const cycle = (t * 1.4 + idx * 0.25) % 1;
      drop.position.y = 2.55 - cycle * 2.1;
    });

    // MyKad card tapping onto BUDI95 pump at MYKAD_TAP_T
    const tapU = smooth(clamp01((t - MYKAD_TAP_T + 0.5) / 0.5));
    const budiZ = ZONES.budi[2];
    this.dyn.mykadCard.position.set(
      THREE.MathUtils.lerp(-0.25, -1.05, tapU),
      THREE.MathUtils.lerp(1.45, 1.65, tapU),
      budiZ - 0.15 - tapU * 0.42
    );

    // 300L Quota gauge filling smoothly
    const qU = smooth(clamp01((t - 84.8) / 4.2));
    const qScale = 0.25 + 0.75 * qU;
    this.dyn.quotaFill.scale.y = qScale;
    this.dyn.quotaFill.position.y = 0.4 + qScale * 1.05;

    // Savings pipe subtle pulse after SAVE_SEAL_T
    const sPulse = t >= SAVE_SEAL_T ? 1 + 0.08 * Math.sin(t * 6) : 1;
    this.dyn.savingsPipe.scale.set(sPulse, 1, sPulse);

    // ---- Stage Characters & FX ----
    const camRight = V(1, 0, 0).applyQuaternion(cam.quaternion);
    const st = stagePetrol(id, t, { pos: cam.position, right: camRight, sun: sunDir });

    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set((p.mirror ? -1 : 1) * (p.sx ?? sc2), p.sy ?? sc2, sc2);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;

    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e = this.fx(fi++);
      e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e.use(!!p.soft);
      e.mesh.visible = true;
      e.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else {
        e.mesh.quaternion.copy(cam.quaternion);
        e.mesh.rotateZ(p.rot ?? 0);
      }
      e.mesh.scale.set(p.w, p.h, 1);
      fused.push(e);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;

    this.pool.flush();
    for (const a of used) a.bind();
    for (const e of fused) e.bind();

    return focus;
  }
}
