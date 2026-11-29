import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import type { SubtitleEntry } from "../config/data";

interface SubtitleOverlayProps {
  subtitles: SubtitleEntry[];
  /** Frames per second — default 30. Pass from useVideoConfig() if needed. */
  fps?: number;
}

/**
 * Persistent bottom-center subtitle renderer.
 * Synced to each scene's local frame via useCurrentFrame().
 *
 * Performance: only opacity changes per frame — no layout reflow.
 * Text swaps only on subtitle boundary changes (rare).
 */
export const SubtitleOverlay: React.FC<SubtitleOverlayProps> = ({
  subtitles,
  fps = 30,
}) => {
  const frame = useCurrentFrame();
  const currentTimeSec = frame / fps;

  // Find the active subtitle entry
  const active = subtitles.find(
    (s) => currentTimeSec >= s.startSec && currentTimeSec < s.endSec
  );

  if (!active) return null;

  const startFrame = active.startSec * fps;
  const endFrame = active.endSec * fps;
  const fadeFrames = 6;

  const opacity = interpolate(
    frame,
    [startFrame, startFrame + fadeFrames, endFrame - fadeFrames, endFrame],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  return (
    <div
      style={{
        position: "absolute",
        bottom: 42,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        // opacity is the only property that changes per frame — GPU composited
        opacity,
        zIndex: 100,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          backgroundColor: "rgba(11, 17, 32, 0.82)",
          borderRadius: 12,
          padding: "12px 24px",
          maxWidth: 1380,
          textAlign: "center",
        }}
      >
        <span
          style={{
            fontFamily: "'Inter', 'Plus Jakarta Sans', sans-serif",
            fontSize: 34,
            fontWeight: 600,
            color: "#FFFFFF",
            lineHeight: 1.4,
            letterSpacing: "-0.01em",
          }}
        >
          {active.text}
        </span>
      </div>
    </div>
  );
};
