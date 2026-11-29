import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { SubtitleEntry } from "../config/data";

interface SubtitleOverlayProps {
  subtitles: SubtitleEntry[];
}

/**
 * Persistent bottom-center subtitle renderer.
 * Synced to each scene's local frame (passed via useCurrentFrame inside the scene's Series.Sequence).
 * - Position: bottom 42px, center-aligned
 * - Container: rgba(11, 17, 32, 0.82), borderRadius 12px, padding 12px 24px
 * - Text: 34px SemiBold white
 * - Animation: smooth fade via interpolate()
 */
export const SubtitleOverlay: React.FC<SubtitleOverlayProps> = ({
  subtitles,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const currentTimeSec = frame / fps;

  // Find the active subtitle entry
  const active = subtitles.find(
    (s) => currentTimeSec >= s.startSec && currentTimeSec < s.endSec
  );

  if (!active) return null;

  // Fade in over first 6 frames of the subtitle, fade out over last 6 frames
  const fadeInFrames = 6;
  const fadeOutFrames = 6;
  const startFrame = active.startSec * fps;
  const endFrame = active.endSec * fps;

  const opacity = interpolate(
    frame,
    [
      startFrame,
      startFrame + fadeInFrames,
      endFrame - fadeOutFrames,
      endFrame,
    ],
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
