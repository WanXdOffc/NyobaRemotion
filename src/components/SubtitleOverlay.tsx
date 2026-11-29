import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import type { SubtitleEntry } from "../config/data";

interface SubtitleOverlayProps {
  subtitles: SubtitleEntry[];
  fps?: number;
}

const FONT_SANS = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";

// Dim (#8E8E93) -> Active (#FFFFFF) RGB endpoints
const DIM_RGB = [142, 142, 147] as const;
const LIT_RGB = [255, 255, 255] as const;

interface WordTiming {
  word: string;
  startFrame: number;
}

/**
 * Computes proportional word start frames based on each word's character length
 * across the subtitle's [startFrame, endFrame] span.
 */
function computeWordTimings(
  text: string,
  startFrame: number,
  endFrame: number
): WordTiming[] {
  const words = text.split(" ");
  const charWeights = words.map((w) => Math.max(1, w.length));
  const totalChars = charWeights.reduce((acc, len) => acc + len, 0);

  // Leave a brief 3-frame margin before endFrame so the last word finishes lighting
  const effectiveSpan = Math.max(1, endFrame - startFrame - 3);

  let cumulativeChars = 0;
  return words.map((word, idx) => {
    const wordStartFrame =
      startFrame + (cumulativeChars / totalChars) * effectiveSpan;
    cumulativeChars += charWeights[idx];
    return { word, startFrame: wordStartFrame };
  });
}

/**
 * Clean, minimal bottom-center subtitle renderer:
 * - Matte dark container (`rgba(9, 9, 11, 0.88)`, `1px solid #27272A`)
 * - Quick 4-frame opacity fade-in/out per line (no slide or bounce)
 * - Character-weighted progressive word illumination (#8E8E93 -> #FFFFFF)
 */
export const SubtitleOverlay: React.FC<SubtitleOverlayProps> = ({
  subtitles,
  fps = 30,
}) => {
  const frame = useCurrentFrame();
  const currentTimeSec = frame / fps;

  const active = subtitles.find(
    (s) => currentTimeSec >= s.startSec && currentTimeSec < s.endSec
  );

  if (!active) return null;

  const startFrame = active.startSec * fps;
  const endFrame = active.endSec * fps;
  const fadeFrames = 4;

  const opacity = interpolate(
    frame,
    [startFrame, startFrame + fadeFrames, endFrame - fadeFrames, endFrame],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const wordTimings = computeWordTimings(active.text, startFrame, endFrame);

  return (
    <div
      style={{
        position: "absolute",
        bottom: 40,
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
          backgroundColor: "rgba(11, 17, 32, 0.90)",
          border: "1px solid rgba(148, 163, 184, 0.22)",
          borderRadius: 6,
          padding: "12px 24px",
          maxWidth: 1360,
          textAlign: "center",
        }}
      >
        <span
          style={{
            fontFamily: FONT_SANS,
            fontSize: 32,
            fontWeight: 500,
            lineHeight: 1.35,
            letterSpacing: "-0.01em",
          }}
        >
          {wordTimings.map((item, i) => {
            // Brief 2.5-frame color transition per word
            const progress = interpolate(
              frame,
              [item.startFrame, item.startFrame + 2.5],
              [0, 1],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
            );

            const r = Math.round(
              DIM_RGB[0] + (LIT_RGB[0] - DIM_RGB[0]) * progress
            );
            const g = Math.round(
              DIM_RGB[1] + (LIT_RGB[1] - DIM_RGB[1]) * progress
            );
            const b = Math.round(
              DIM_RGB[2] + (LIT_RGB[2] - DIM_RGB[2]) * progress
            );

            return (
              <React.Fragment key={i}>
                <span style={{ color: `rgb(${r},${g},${b})` }}>
                  {item.word}
                </span>
                {i < wordTimings.length - 1 ? " " : null}
              </React.Fragment>
            );
          })}
        </span>
      </div>
    </div>
  );
};
