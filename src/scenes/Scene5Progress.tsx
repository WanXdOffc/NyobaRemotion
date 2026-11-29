import React from "react";
import { Audio, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { staticFile } from "remotion";
import { SUBTITLES_SCENE5 } from "../config/data";
import { SubtitleOverlay } from "../components/SubtitleOverlay";

/** Scene 5 — Progress Honesty, Next Steps & Outro (placeholder) */
export const Scene5Progress: React.FC = () => {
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
      <Audio src={staticFile("audio/05_progress_next.mp3")} volume={1.0} />

      <div
        style={{
          border: "1px solid rgba(59, 130, 246, 0.4)",
          borderRadius: 16,
          padding: "40px 60px",
          backgroundColor: "#151F32",
          textAlign: "center",
          marginBottom: 140,
        }}
      >
        <div style={{ color: "#3B82F6", fontSize: 14, fontWeight: 600, letterSpacing: "0.1em", marginBottom: 16 }}>
          SCENE 5 — COMING SOON
        </div>
        <div style={{ color: "#F8FAFC", fontSize: 48, fontWeight: 800 }}>
          Progress & Next Steps
        </div>
        <div style={{ color: "#CBD5E1", fontSize: 24, marginTop: 12 }}>
          Honest Status • Supabase + YAMNet + Figma Done
        </div>
      </div>

      <SubtitleOverlay subtitles={SUBTITLES_SCENE5} />
    </div>
  );
};
