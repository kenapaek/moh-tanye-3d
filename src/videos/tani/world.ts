// The whole Malaysian 3D cartoon world as one three.js scene: sky, clouds, sun disc/halo, lights,
// painted static zones (buildTaniWorld), dynamic animated props, and cast sprites.
import * as THREE from "three";
import { buildTaniWorld, lam, crateTex, V } from "./build";
import { ctex, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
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

export class World {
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

  // Dynamic props
  private swapRaub: THREE.Mesh;
  private swapFake: THREE.Mesh;
  private qrBeam: THREE.Mesh;
  private qrCubes: THREE.Mesh[] = [];
  private padlockGroup: THREE.Group;
  private padlockShackle: THREE.Mesh;
  private eudrGate: THREE.Mesh;
  private satGroup: THREE.Group;
  private satCone: THREE.Mesh;
  private geoBeacon: THREE.Mesh;
  private geoBeaconMat: THREE.MeshBasicMaterial;
  private xrayCrate: THREE.Mesh;
  private xrayBeam: THREE.Mesh;

  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4();
  private v = new THREE.Vector3();
  private sph = new THREE.Sphere();

  constructor() {
    const R = this.root;

    // ---- Sky dome + Sun + Clouds ----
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
    this.sun.shadow.mapSize.set(1024, 1024);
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
      m.position.set(i * 60 - 30, 110 + (i % 3) * 35, -380 - (i % 3) * 70);
      m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m);
      R.add(m);
    }

    // ---- Static scenery ----
    buildTaniWorld(R);

    // ---- Dynamic props ----
    // 1. Tunnel swap crates
    const crateGeo = new THREE.BoxGeometry(0.95, 0.95, 0.95);
    this.swapRaub = new THREE.Mesh(crateGeo, lam("crateRaub", () => ({ map: crateTex("RAUB", "#d99b52", "#15803d") })));
    this.swapFake = new THREE.Mesh(crateGeo, lam("crateFake", () => ({ map: crateTex("FAKE", "#c47d53", "#b91c1c") })));
    this.swapRaub.castShadow = this.swapFake.castShadow = true;
    R.add(this.swapRaub, this.swapFake);

    // 2. QR scanner laser beam & floating blockchain cubes
    const beamMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.3, 2.2, 0.8),
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.qrBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.35, 1.6, 12), beamMat);
    this.qrBeam.rotation.z = Math.PI / 2;
    this.qrBeam.layers.set(NOINK);
    R.add(this.qrBeam);

    const cubeGeo = new THREE.BoxGeometry(0.45, 0.45, 0.45);
    const cubeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 1.6, 2.4) });
    for (let i = 0; i < 4; i++) {
      const c = new THREE.Mesh(cubeGeo, cubeMat);
      c.layers.set(NOINK);
      this.qrCubes.push(c);
      R.add(c);
    }

    // 3. Vault padlock
    this.padlockGroup = new THREE.Group();
    this.padlockGroup.position.set(ZONES.vault, D0 + 1.35, 1.15);
    const lockBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.75, 0.3),
      lam("gold", () => ({ color: "#f59e0b" }))
    );
    lockBody.castShadow = true;
    this.padlockShackle = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.08, 8, 18, Math.PI),
      lam("metalLight", () => ({ color: "#9aa5b4" }))
    );
    this.padlockShackle.position.set(0, 0.38, 0);
    this.padlockGroup.add(lockBody, this.padlockShackle);
    R.add(this.padlockGroup);

    // 4. EUDR gate barrier
    this.eudrGate = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 2.4, 0.28),
      twoTone(new THREE.MeshLambertMaterial({ color: "#dc2626" }))
    );
    this.eudrGate.castShadow = true;
    R.add(this.eudrGate);

    // 5. Orbital satellite + scan cone
    this.satGroup = new THREE.Group();
    const satBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 1.1, 10),
      lam("metalLight", () => ({ color: "#9aa5b4" }))
    );
    satBody.rotation.z = Math.PI / 2;
    const panelMat = twoTone(new THREE.MeshLambertMaterial({ color: "#1d4ed8" }));
    const panL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 2.2), panelMat);
    panL.position.set(-1.15, 0, 0);
    const panR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 2.2), panelMat);
    panR.position.set(1.15, 0, 0);
    const dish = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.3, 12), lam("gold", () => ({ color: "#f59e0b" })));
    dish.position.set(0, -0.5, 0);
    this.satGroup.add(satBody, panL, panR, dish);
    R.add(this.satGroup);

    this.satCone = new THREE.Mesh(
      new THREE.ConeGeometry(4.2, 8.5, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(0.2, 1.5, 2.2),
        transparent: true,
        opacity: 0.13,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.satCone.layers.set(NOINK);
    R.add(this.satCone);

    // 6. GeoSawit alarm beacon
    this.geoBeaconMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.25, 0.25) });
    this.geoBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), this.geoBeaconMat);
    this.geoBeacon.position.set(ZONES.geo + 0.8, D0 + 2.85, -0.5);
    this.geoBeacon.layers.set(NOINK);
    R.add(this.geoBeacon);

    // 7. X-Ray conveyor crate & beam
    this.xrayCrate = new THREE.Mesh(crateGeo, lam("crateRaub", () => ({ map: crateTex("RAUB", "#d99b52", "#15803d") })));
    this.xrayCrate.castShadow = true;
    R.add(this.xrayCrate);

    this.xrayBeam = new THREE.Mesh(
      new THREE.PlaneGeometry(1.6, 2.1),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(0.2, 2.5, 0.9),
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.xrayBeam.position.set(ZONES.xray, D0 + 1.7, 0);
    this.xrayBeam.rotation.y = Math.PI / 2;
    this.xrayBeam.layers.set(NOINK);
    R.add(this.xrayBeam);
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

    // ---- Camera ----
    const c = camAt(id, f);
    cam.position.set(...c.pos);
    cam.up.set(0, 1, 0);
    cam.lookAt(...c.look);
    cam.rotateZ(c.roll);
    cam.fov = c.fov;
    cam.near = 0.2;
    cam.far = 1500;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const focus = V(...c.look);
    const dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);

    // ---- Lighting & Two-Tone Uniforms ----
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
    TONE.uShadeCol.value.set(...L.shade);
    TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert;
    TONE.uSideK.value = L.sideK;
    TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...K.bounce);
    TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint);
    CHAR.uCharShade.value = L.charShade;
    CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad;
    CHAR.uSideTint.value.set(...L.sideTint);

    // ---- Sky, Fog, Sun, Clouds ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color);
    this.fog.near = L.fogNear;
    this.fog.far = L.fogFar;
    scene.fog = this.fog;
    scene.background = null;

    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position);
      this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i];
      const mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
    }

    // ---- Pose Dynamic Props ----
    // 1. Tunnel swap crates
    const swapU = clamp01((t - 7.0) / 4.2);
    this.swapRaub.position.set(ZONES.tunnel - 2.6 + swapU * 1.5, D0 + 0.58, 0.15);
    this.swapFake.position.set(ZONES.tunnel + 2.6 - swapU * 1.5, D0 + 0.58, 1.35);

    // 2. QR beam & floating cubes
    const qrOn = t >= QR_SCAN_T - 0.8 && t < 27.2;
    this.qrBeam.visible = qrOn;
    if (qrOn) {
      const scanY = D0 + 1.55 + Math.sin(t * 9) * 0.35;
      this.qrBeam.position.set(ZONES.orchard + 2.9, scanY, 0.45);
    }
    for (let i = 0; i < this.qrCubes.length; i++) {
      const cube = this.qrCubes[i];
      const rise = clamp01((t - QR_SCAN_T - i * 0.25) / 1.4);
      cube.visible = rise > 0 && t < 27.5;
      if (cube.visible) {
        cube.position.set(
          ZONES.orchard + 3.5 + Math.sin(t * 2 + i * 1.6) * 0.7,
          D0 + 2.2 + rise * 2.2 + Math.sin(t * 3 + i) * 0.12,
          0.35 + Math.cos(t * 2 + i) * 0.4
        );
        cube.rotation.set(t * 1.2 + i, t * 1.5 + i, 0);
      }
    }

    // 3. Vault padlock slam
    const lockU = smooth((t - (VAULT_LOCK_T - 0.35)) / 0.35);
    this.padlockShackle.position.y = 0.62 - lockU * 0.24;

    // 4. EUDR gate slam
    const gateU = smooth((t - (EUDR_SLAM_T - 0.35)) / 0.35);
    this.eudrGate.position.set(ZONES.eudr, D0 + 3.6 - gateU * 2.4, -0.55);

    // 5. Orbital satellite & scan cone
    const satX = ZONES.sat + Math.sin(t * 0.6) * 2.5;
    this.satGroup.position.set(satX, D0 + 8.6, -1.5);
    this.satGroup.rotation.y = Math.sin(t * 0.4) * 0.25;
    this.satCone.position.set(satX, D0 + 4.3, -1.5);

    // 6. GeoSawit blinking beacon
    const alertOn = t >= ALERT_PING_T;
    this.geoBeacon.visible = alertOn && Math.sin(t * 14) > -0.2;

    // 7. X-Ray conveyor crate & beam
    const xU = clamp01((t - 58.0) / 4.8);
    this.xrayCrate.position.set(ZONES.xray - 2.6 + xU * 5.2, D0 + 1.12, 0);
    this.xrayBeam.visible = t >= XRAY_STAMP_T - 1.2;

    // ---- Cast Sprites & FX ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right, sun: sunDir });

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
