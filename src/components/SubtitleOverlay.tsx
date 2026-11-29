import React from "react";
import { interpolate, spring, useCurrentFrame } from "remotion";
import type { SubtitleEntry } from "../config/data";

interface SubtitleOverlayProps {
  subtitles: SubtitleEntry[];
  fps?: number;
  /** Accent bar color — defaults to Electric Blue */
  accentColor?: string;
}

// ─── HighlightedLine ─────────────────────────────────────────
/**
 * Splits the subtitle text into individual words.
 * Words illuminate progressively left→right over the entry's duration:
 *   - Dim state : rgba(248, 250, 252, 0.45) — readable but quiet
 *   - Lit state : #FFFFFF
 * Uses interpolate() only — no font-size change, no bounce.
 */
const HighlightedLine: React.FC<{
  text: string;
  frame: number;
  startFrame: number;
  endFrame: number;
}> = ({ text, frame, startFrame, endFrame }) => {
  const words = text.split(" ");
  const totalSpan = endFrame - startFrame;
  // Each word lights up over a window of roughly 1/wordCount of the total span
  const windowPerWord = totalSpan / words.length;

  return (
    <>
      {words.map((word, i) => {
        // Word i starts lighting at: startFrame + i × windowPerWord
        // and reaches full brightness after one windowPerWord
        const wordStart = startFrame + i * windowPerWord;
        const wordEnd = wordStart + windowPerWord;

        const brightness = interpolate(frame, [wordStart, wordEnd], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });

        // Lerp r,g,b manually to stay on GPU path (no string parsing per frame)
        // dim = rgba(248,250,252,0.45), lit = rgba(255,255,255,1)
        const r = Math.round(248 + (255 - 248) * brightness);
        const g = Math.round(250 + (255 - 250) * brightness);
        const b = Math.round(252 + (255 - 252) * brightness);
        const a = 0.45 + (1 - 0.45) * brightness;
        const color = `rgba(${r},${g},${b},${a})`;

        return (
          <span
            key={i}
            style={{
              color,
              // No transform, no font-size change — only color changes
              // Color is composited by the browser's paint step, not layout
              marginRight: i < words.length - 1 ? "0.3em" : 0,
              display: "inline-block",
            }}
          >
            {word}
          </span>
        );
      })}
    </>
  );
};

// ─── SubtitleOverlay ─────────────────────────────────────────
/**
 * "Clean Progressive Highlight" subtitle renderer.
 *
 * Performance contract:
 *  - Container translates in once per subtitle entry (spring-driven translateY).
 *  - Per-frame work: opacity lerp on wrapper + color lerp per word.
 *  - NO backdropFilter, NO boxShadow, NO filter: blur.
 *  - GPU-composited: only opacity + color mutate per frame.
 */
export const SubtitleOverlay: React.FC<SubtitleOverlayProps> = ({
  subtitles,
  fps = 30,
  accentColor = "#3B82F6",
}) => {
  const frame = useCurrentFrame();
  const currentTimeSec = frame / fps;

  // Active subtitle entry
  const active = subtitles.find(
    (s) => currentTimeSec >= s.startSec && currentTimeSec < s.endSec
  );

  if (!active) return null;

  const startFrame = active.startSec * fps;
  const endFrame = active.endSec * fps;
  const fadeFrames = 5;

  // Container fade (opacity only — GPU composited)
  const opacity = interpolate(
    frame,
    [startFrame, startFrame + fadeFrames, endFrame - fadeFrames, endFrame],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Entry slide — spring with heavy damping = smooth, zero bounce
  const slideProgress = spring({
    frame: frame - startFrame,
    fps,
    config: { damping: 200, stiffness: 180, mass: 1 },
  });
  const translateY = interpolate(slideProgress, [0, 1], [8, 0]);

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
        // translateY on this wrapper — single GPU layer, no layout
        transform: `translateY(${translateY}px)`,
        zIndex: 100,
        pointerEvents: "none",
        willChange: "transform, opacity",
      }}
    >
      {/* Pill/card container */}
      <div
        style={{
          position: "relative",
          backgroundColor: "rgba(11, 17, 32, 0.88)",
          border: "1px solid rgba(255, 255, 255, 0.14)",
          borderRadius: 12,
          padding: "14px 26px 14px 32px", // extra left for accent bar
          maxWidth: 1380,
          textAlign: "left",
          display: "flex",
          alignItems: "center",
          // No boxShadow, no backdropFilter
        }}
      >
        {/* Accent bar — static, never re-renders */}
        <div
          style={{
            position: "absolute",
            left: 0,
            top: "50%",
            transform: "translateY(-50%)",
            width: 4,
            height: "60%",
            backgroundColor: accentColor,
            borderRadius: "0 3px 3px 0",
          }}
        />

        {/* Progressive word-highlight text */}
        <span
          style={{
            fontFamily: "'Inter', 'Plus Jakarta Sans', sans-serif",
            fontSize: 34,
            fontWeight: 600,
            lineHeight: 1.45,
            letterSpacing: "-0.01em",
            // text-align center via flex justify-content on parent
          }}
        >
          <HighlightedLine
            text={active.text}
            frame={frame}
            startFrame={startFrame}
            endFrame={endFrame}
          />
        </span>
      </div>
    </div>
  );
};
