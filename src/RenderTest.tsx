import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";

const Box: React.FC<{ frame: number }> = ({ frame }) => {
  const r = frame * 0.045;
  return (
    <mesh rotation={[r * 0.7, r, 0]} position={[0, Math.sin(frame * 0.08) * 0.25, 0]}>
      <boxGeometry args={[1.9, 1.9, 1.9]} />
      <meshStandardMaterial color="#ff7a1a" roughness={0.35} metalness={0.1} />
    </mesh>
  );
};

export const RenderTest: React.FC = () => {
  const frame = useCurrentFrame();
  const scale = interpolate(frame, [0, 89], [0.92, 1.05]);
  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(180deg,#8fd0ff 0%,#ffe3b3 62%,#ffb37a 100%)",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <ThreeCanvas width={1080} height={1920} camera={{ position: [0, 0.4, 6.2], fov: 45 }}>
        <ambientLight intensity={0.85} />
        <directionalLight position={[4, 6, 5]} intensity={1.6} />
        <Box frame={frame} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.55, 0]}>
          <planeGeometry args={[14, 14]} />
          <meshStandardMaterial color="#3f9e4d" roughness={0.9} />
        </mesh>
      </ThreeCanvas>
      <div
        style={{
          position: "absolute", top: 150, width: "100%", textAlign: "center",
          transform: `scale(${scale})`, color: "#10233f",
          fontSize: 92, fontWeight: 900, letterSpacing: 2,
          textShadow: "0 4px 0 rgba(255,255,255,.65)",
        }}
      >
        RENDER TEST
      </div>
      <div
        style={{
          position: "absolute", bottom: 190, width: "100%", textAlign: "center",
          color: "#ffffff", fontSize: 54, fontWeight: 800,
          textShadow: "0 3px 10px rgba(0,0,0,.45)",
        }}
      >
        GitHub Actions · frame {frame}
      </div>
    </AbsoluteFill>
  );
};
