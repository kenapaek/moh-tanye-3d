// Episode 2: "Kenapa Petrol RON95 Malaysia Antara Termurah Di Dunia?"
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { PetrolWorld } from "./world";
import { InkPass, noInkFallback } from "../tani/ink";
import { LensBlur, GrainEffect } from "../tani/lensblur";
import { GradeEffect, GradeParams, GRADE_STRENGTH } from "../tani/grade";
import { TOTAL, SHOTS, layersAt, dofAt } from "./story";
import { BurnInSubtitles } from "./subtitles";

const PETROL_GRADES: Record<"day" | "golden", GradeParams> = {
  day: { ky: [0, 0.085, 0.24, 0.51, 0.81, 0.945, 1], sat: [1.08, 1.24, 1.30], tintS: [0.015, 0.002], tintM: [0, 0], tintH: [0.005, 0], vig: [0.15, 0.45] },
  golden: { ky: [0, 0.08, 0.22, 0.50, 0.80, 0.93, 1], sat: [1.06, 1.22, 1.28], tintS: [0.022, 0.002], tintM: [0, 0], tintH: [-0.012, 0.006], vig: [0.20, 0.40] },
};

export const PETROL_FRAMES = TOTAL;

type PostToggles = { ink: boolean; lens: boolean; pre: boolean; bloom: boolean; grade: boolean; grain: boolean };
const toggles = (): PostToggles => ({
  ink: true,
  lens: true,
  pre: true,
  bloom: true,
  grade: true,
  grain: false,
  ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}),
});

const makeBloom = () =>
  new BloomEffect({
    blendFunction: BlendFunction.ADD,
    intensity: 0.5,
    luminanceThreshold: 1.0,
    luminanceSmoothing: 0.2,
    mipmapBlur: true,
    levels: 6,
    radius: 0.6,
  });

const fwd = new THREE.Vector3();
const fpt = new THREE.Vector3();

export const PetrolInner: React.FC<{ id: number; frameOverride?: number }> = ({ id, frameOverride }) => {
  const cur = useCurrentFrame();
  const f = frameOverride ?? cur;
  const { camera, scene } = useThree();
  const world = useMemo(() => new PetrolWorld(), []);
  const target = useMemo(() => new THREE.Vector3(), []);
  const on = useMemo(toggles, []);
  const fx = useMemo(
    () => ({
      ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
      lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
      bloom: makeBloom(),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
      grade: new GradeEffect(PETROL_GRADES.day, GRADE_STRENGTH.day),
      grain: new GrainEffect({ amount: 0.025, cellPx: 1.5 }),
    }),
    [camera, scene]
  );
  useEffect(() => () => { (fx.ink as { dispose?: () => void }).dispose?.(); }, [fx]);

  const post = useMemo(() => {
    const items: React.ReactElement[] = [];
    if (on.ink) items.push(<primitive key="ink" object={fx.ink} dispose={null} />);
    if (on.lens && on.pre) items.push(<primitive key="pre" object={fx.lens.pre} dispose={null} />);
    if (on.lens) items.push(<primitive key="lens" object={fx.lens.main} dispose={null} />);
    if (on.bloom) items.push(<primitive key="bloom" object={fx.bloom} dispose={null} />);
    items.push(<primitive key="tone" object={fx.tone} dispose={null} />);
    if (on.grade) items.push(<primitive key="grade" object={fx.grade} dispose={null} />);
    if (on.grain) items.push(<primitive key="grain" object={fx.grain} dispose={null} />);
    return <EffectComposer multisampling={0}>{items}</EffectComposer>;
  }, [fx, on]);

  const cam = camera as THREE.PerspectiveCamera;
  target.copy(world.update(id, f, cam, scene));
  noInkFallback(world.root);

  const d = dofAt(f);
  cam.getWorldDirection(fwd);
  if (d.focus) fpt.set(...d.focus(f));
  else fpt.copy(target);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = d.cInf;
  fx.grade.set(PETROL_GRADES[SHOTS[id - 1].light]);
  fx.grade.amount = GRADE_STRENGTH[SHOTS[id - 1].light];
  fx.grain.seed = f;

  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
const ShotView: React.FC<{ id: number; alpha: number }> = ({ id, alpha }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas
      width={720}
      height={1280}
      {...(dprOverride() ? { dpr: dprOverride() } : {})}
      shadows="basic"
      gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.2, far: 1500 }}
    >
      <PetrolInner id={id} />
    </ThreeCanvas>
  </AbsoluteFill>
);

export const PetrolShort: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      {layersAt(f).map((l, i) => (
        <ShotView key={i ? "over" : "base"} id={l.id} alpha={l.alpha} />
      ))}
      <BurnInSubtitles />
    </AbsoluteFill>
  );
};
