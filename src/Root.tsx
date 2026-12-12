import React from "react";
import { Composition, Still } from "remotion";
import { TaniShort, TANI_FRAMES } from "./videos/tani/TaniShort";
import { MohTanyeCover } from "./videos/tani/CoverCard";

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
    <Still
      id="MohTanyeCover"
      component={MohTanyeCover}
      width={720}
      height={1280}
      defaultProps={{
        title: "MOH TANYE",
        subtitle: "MACAM MANA BLOCKCHAIN & SATELIT JAGA DURIAN & SAWIT?",
        shotId: 11,
        frame: 1900,
      }}
    />
  </>
);
