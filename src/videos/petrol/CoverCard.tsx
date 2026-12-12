import React from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { PetrolInner } from "./PetrolShort";

export type PetrolCoverProps = {
  title?: string;
  subtitle?: string;
  shotId?: number;
  frame?: number;
};

export const MohTanyePetrolCover: React.FC<PetrolCoverProps> = ({
  title = "MOH TANYE",
  subtitle = "KENAPA PETROL RON95 MALAYSIA ANTARA TERMURAH DI DUNIA?",
  shotId = 1,
  frame = 180,
}) => {
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      <ThreeCanvas
        width={720}
        height={1280}
        shadows="basic"
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 40, near: 0.2, far: 1500 }}
      >
        <PetrolInner id={shotId} frameOverride={frame} />
      </ThreeCanvas>

      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(15,23,42,0.72) 0%, rgba(15,23,42,0.08) 38%, rgba(15,23,42,0.05) 64%, rgba(15,23,42,0.78) 100%)",
          pointerEvents: "none",
        }}
      />

      <AbsoluteFill
        style={{
          justifyContent: "flex-start",
          alignItems: "center",
          paddingTop: 110,
          paddingLeft: 32,
          paddingRight: 32,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            backgroundColor: "#fde047",
            border: "6px solid #0f172a",
            borderRadius: 28,
            padding: "18px 42px",
            boxShadow: "0 10px 0 #0f172a",
            transform: "rotate(-2deg)",
          }}
        >
          <span
            style={{
              fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
              fontSize: 68,
              fontWeight: 900,
              color: "#0f172a",
              letterSpacing: 2,
            }}
          >
            {title}
          </span>
        </div>
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          justifyContent: "flex-end",
          alignItems: "center",
          paddingBottom: 115,
          paddingLeft: 36,
          paddingRight: 36,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            backgroundColor: "rgba(15, 23, 42, 0.86)",
            border: "4px solid #ffffff",
            borderRadius: 22,
            padding: "16px 26px",
            maxWidth: 640,
            textAlign: "center",
            boxShadow: "0 8px 0 rgba(15, 23, 42, 0.95)",
          }}
        >
          <span
            style={{
              fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
              fontSize: 32,
              fontWeight: 800,
              lineHeight: 1.25,
              color: "#ffffff",
            }}
          >
            {subtitle}
          </span>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
