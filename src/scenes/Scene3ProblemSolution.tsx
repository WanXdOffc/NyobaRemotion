import React from "react";
import { Audio, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { staticFile } from "remotion";
import { SUBTITLES_SCENE3 } from "../config/data";
import { SubtitleOverlay } from "../components/SubtitleOverlay";

/** Scene 3 — Problem, Target Users, Solution & Benefits (placeholder) */
export const Scene3ProblemSolution: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const opacity = interpolate(frame, [0, 15], [0, 1], {
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        width,
        height,
        backgroundColor: "#0B1120",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        opacity,
        fontFamily: "'Inter', sans-serif",
        position: "relative",
      }}
    >
      <Audio src={staticFile("audio/03_problem_solution.mp3")} volume={1.0} />

      <div
        style={{
          border: "1px solid rgba(239, 68, 68, 0.4)",
          borderRadius: 16,
          padding: "40px 60px",
          backgroundColor: "#151F32",
          textAlign: "center",
          marginBottom: 140,
        }}
      >
        <div style={{ color: "#EF4444", fontSize: 14, fontWeight: 600, letterSpacing: "0.1em", marginBottom: 16 }}>
          SCENE 3 — COMING SOON
        </div>
        <div style={{ color: "#F8FAFC", fontSize: 48, fontWeight: 800 }}>
          Problem & Solution
        </div>
        <div style={{ color: "#CBD5E1", fontSize: 24, marginTop: 12 }}>
          Neighborhood Safety Survey (n = 34)
        </div>
      </div>

      <SubtitleOverlay subtitles={SUBTITLES_SCENE3} />
    </div>
  );
};
