// "Durian & Sawit" — 68.5 s vertical 3D cartoon short (flat 2D characters in a painted 3D world).
// Post chain: InkPass -> LensBlur (pre + main) -> [Bloom + ToneMappingMode.NEUTRAL + GradeEffect].
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World } from "./world";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur, GrainEffect } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";
import { TOTAL, SHOTS, layersAt, dofAt } from "./story";
import { BurnInSubtitles } from "./subtitles";

export const TANI_FRAMES = TOTAL;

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

export const Inner: React.FC<{ id: number; frameOverride?: number }> = ({ id, frameOverride }) => {
  const cur = useCurrentFrame();
  const f = frameOverride ?? cur;
  const { camera, scene } = useThree();
  const world = useMemo(() => new World(), []);
  const target = useMemo(() => new THREE.Vector3(), []);
  const on = useMemo(toggles, []);
  const fx = useMemo(
    () => ({
      ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
      lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
      bloom: makeBloom(),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
      grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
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
  gradeFor(fx.grade, SHOTS[id - 1].light);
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
      <Inner id={id} />
    </ThreeCanvas>
  </AbsoluteFill>
);

export const TaniShort: React.FC = () => {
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
