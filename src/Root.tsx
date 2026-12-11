import React from "react";
import { Composition } from "remotion";
import { TaniShort, TANI_FRAMES } from "./videos/tani/TaniShort";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="TaniShort"
      component={TaniShort}
      durationInFrames={TANI_FRAMES}
      fps={30}
      width={720}
      height={1280}
    />
  </>
);
