import React from "react";
import {
  Audio,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { staticFile } from "remotion";
import { SCENE_DURATIONS_SEC, FPS } from "../config/timing";
import { SUBTITLES_SCENE1 } from "../config/data";
import { SubtitleOverlay } from "../components/SubtitleOverlay";

// ─── Constants ────────────────────────────────────────────────
const BG = "#0B1120";
const BLUE = "#3B82F6";
const RED = "#EF4444";
const TEXT_PRIMARY = "#F8FAFC";

// Scene split point in frames (3.3s × 30fps = 99 frames)
const PHRASE2_START_SEC = 3.3;
const PHRASE2_START_FRAME = Math.round(PHRASE2_START_SEC * FPS);

// Waveform: 28 bars max (GPU-friendly)
const BAR_COUNT = 28;
const BAR_W = 14;
const BAR_GAP = 10;
const MAX_BAR_H = 200; // px — fixed max; we scale via transform not height mutation

// Scene 1 total frames (derived from timing config)
const SCENE1_TOTAL_FRAMES = Math.ceil(SCENE_DURATIONS_SEC.scene1 * FPS);

// ─── Helpers ──────────────────────────────────────────────────

/** Deterministic pseudo-noise — no Math.random(), pure frame + index */
function pseudoNoise(idx: number, frame: number): number {
  const a = Math.sin(idx * 1.618033 + frame * 0.071) * 43758.5453;
  return a - Math.floor(a);
}

/**
 * Returns a 0–1 scale factor for each bar.
 * Uses multi-sine composition — deterministic, no randomness.
 */
function barScale(idx: number, frame: number, amplitude: number): number {
  const t = idx / BAR_COUNT;
  const w1 = Math.sin(t * Math.PI * 2.5 + frame * 0.09) * 0.45;
  const w2 = Math.sin(t * Math.PI * 6.1 + frame * 0.13 + 0.8) * 0.25;
  const w3 = pseudoNoise(idx, frame) * 0.3;
  const raw = 0.12 + (w1 + w2 + w3) * 0.88;
  return Math.max(0.05, Math.min(1.0, raw)) * amplitude;
}

/** Fast hex-channel lerp — called once per bar per frame, kept minimal */
function lerpChannel(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * t);
}

// Pre-parsed color channels to avoid repeated parseInt each frame
const BLUE_RGB = { r: 0x3b, g: 0x82, b: 0xf6 };
const RED_RGB  = { r: 0xef, g: 0x44, b: 0x44 };

function mixColor(t: number): string {
  return `rgb(${lerpChannel(BLUE_RGB.r, RED_RGB.r, t)},${lerpChannel(BLUE_RGB.g, RED_RGB.g, t)},${lerpChannel(BLUE_RGB.b, RED_RGB.b, t)})`;
}

// ─── BackgroundGrid ───────────────────────────────────────────
/**
 * Static SVG grid — rendered once (no frame-driven props).
 * Wrapped in React.memo so it never re-renders during playback.
 */
const BackgroundGrid = React.memo<{ width: number; height: number }>(
  ({ width, height }) => {
    const cols = 18;
    const rows = 10;
    const cellW = width / cols;
    const cellH = height / rows;

    return (
      <svg
        style={{ position: "absolute", top: 0, left: 0, opacity: 0.065 }}
        width={width}
        height={height}
      >
        {Array.from({ length: cols + 1 }, (_, i) => (
          <line key={`v${i}`} x1={i * cellW} y1={0} x2={i * cellW} y2={height}
            stroke="#3B82F6" strokeWidth={0.5} />
        ))}
        {Array.from({ length: rows + 1 }, (_, i) => (
          <line key={`h${i}`} x1={0} y1={i * cellH} x2={width} y2={i * cellH}
            stroke="#3B82F6" strokeWidth={0.5} />
        ))}
      </svg>
    );
  }
);

// ─── StaticGlow ───────────────────────────────────────────────
/**
 * Replaces the old animated RadialGlow SVG.
 * Uses a CSS radial-gradient — painted once by the GPU, zero JS per frame.
 * Opacity is the only animated property (GPU-composited, no layout).
 */
const StaticGlow: React.FC<{ color: string; opacity: number }> = ({
  color,
  opacity,
}) => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      // Single radial gradient centred at the visual focus point
      background: `radial-gradient(ellipse 55% 48% at 50% 42%, ${color}44 0%, transparent 70%)`,
      opacity,
      // No filter: blur — the gradient itself achieves softness
    }}
  />
);

// ─── WaveformBars ─────────────────────────────────────────────
/**
 * 28 bars rendered as fixed-height divs scaled via transform: scaleY().
 * - transform mutations are GPU-composited: no layout reflow.
 * - No filter: blur on individual bars (costly per element).
 * - Single soft box-shadow on the wrapper SVG for overall ambience.
 */
const WaveformBars: React.FC<{
  frame: number;
  redMix: number;
  amplitude: number;
  centerY: number; // absolute px from top
  width: number;
}> = ({ frame, redMix, amplitude, centerY, width }) => {
  const totalW = BAR_COUNT * (BAR_W + BAR_GAP) - BAR_GAP;
  const startX = (width - totalW) / 2;
  const barColor = mixColor(redMix);

  return (
    <div style={{ position: "absolute", top: 0, left: 0, width, height: "100%", opacity: 0.75 }}>
      {Array.from({ length: BAR_COUNT }, (_, i) => {
        const scale = barScale(i, frame, amplitude);
        const x = startX + i * (BAR_W + BAR_GAP);

        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              // Anchor the bar's CENTER at centerY using top + negative margin trick
              top: centerY - MAX_BAR_H / 2,
              width: BAR_W,
              height: MAX_BAR_H,
              borderRadius: 5,
              backgroundColor: barColor,
              // scaleY from center — GPU composited, zero layout reflow
              transform: `scaleY(${scale})`,
              transformOrigin: "center center",
              // No filter: blur per bar — too expensive at 28× per frame
              // A single low-opacity duplicate gives depth without blur cost:
              opacity: 0.85 + redMix * 0.1,
            }}
          />
        );
      })}
    </div>
  );
};

// ─── KineticWord ──────────────────────────────────────────────
/**
 * Per-word spring animation.
 * Uses transform + opacity — both GPU-composited, no layout triggers.
 */
const KineticWord: React.FC<{
  word: string;
  delay: number;
  frame: number;
  fps: number;
  color?: string;
  size?: number;
  weight?: number;
}> = ({ word, delay, frame, fps, color = TEXT_PRIMARY, size = 92, weight = 800 }) => {
  const progress = spring({
    frame: frame - delay,
    fps,
    config: { damping: 14, stiffness: 160, mass: 0.8 },
  });

  const opacity = interpolate(progress, [0, 1], [0, 1]);
  const translateY = interpolate(progress, [0, 1], [28, 0]);
  const scale = interpolate(progress, [0, 1], [0.9, 1]);

  return (
    <span
      style={{
        display: "inline-block",
        // Single transform string — browser composites in one pass
        transform: `translateY(${translateY}px) scale(${scale})`,
        opacity,
        color,
        fontSize: size,
        fontWeight: weight,
        fontFamily: "'Inter', 'Plus Jakarta Sans', sans-serif",
        letterSpacing: "-0.03em",
        lineHeight: 1.1,
        marginRight: "0.22em",
        // will-change hints GPU layer promotion for the transform
        willChange: "transform, opacity",
      }}
    >
      {word}
    </span>
  );
};

// ─── Scene1Hook (main) ────────────────────────────────────────
export const Scene1Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  // ── Transition: blue → red at PHRASE2_START_FRAME ──
  const redMix = interpolate(
    frame,
    [PHRASE2_START_FRAME - 6, PHRASE2_START_FRAME + 18],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // ── Waveform amplitude envelope ──
  const amplitude = interpolate(
    frame,
    [0, 18, 38, SCENE1_TOTAL_FRAMES - 9],
    [0.15, 0.7, 0.88, 0.82],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // ── Scene-level fade in / out ──
  const sceneOpacity = interpolate(frame, [0, 8], [0, 1], {
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(
    frame,
    [SCENE1_TOTAL_FRAMES - 10, SCENE1_TOTAL_FRAMES],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const finalOpacity = sceneOpacity * fadeOut;

  // ── Glow color ──
  const glowColor = redMix > 0.5 ? RED : BLUE;

  // ── Glow opacity — slow pulse via sine ──
  const glowOpacity = interpolate(
    Math.sin(frame * 0.04),
    [-1, 1],
    [0.28, 0.48]
  );

  // ── Kinetic text phrases ──
  const phrase1Words = ["Quiet", "street.", "Sudden", "danger."];
  const phrase2Words = ["No", "time", "to", "unlock", "your", "phone."];

  const phrase1Opacity = interpolate(
    frame,
    [PHRASE2_START_FRAME - 10, PHRASE2_START_FRAME + 5],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const phrase2Opacity = interpolate(
    frame,
    [PHRASE2_START_FRAME, PHRASE2_START_FRAME + 8],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // ── Accent line width ──
  const accentW = interpolate(frame, [0, 28], [0, 560], {
    extrapolateRight: "clamp",
  });
  const accentColor = redMix > 0.5 ? RED : BLUE;

  // Visual anchor: waveform center at 42% of height
  const waveformCenterY = height * 0.42;

  // Safe content zone: top → (height − 148px)
  const safeContentHeight = height - 148;

  return (
    <div
      style={{
        width,
        height,
        backgroundColor: BG,
        position: "relative",
        overflow: "hidden",
        opacity: finalOpacity,
      }}
    >
      {/* Narration */}
      <Audio src={staticFile("audio/01_hook.mp3")} volume={1.0} />

      {/* Layer 1: Static grid (memoized — never re-renders) */}
      <BackgroundGrid width={width} height={height} />

      {/* Layer 2: CSS radial glow — GPU paint, no filter:blur */}
      <StaticGlow color={glowColor} opacity={glowOpacity} />

      {/* Layer 3: Waveform bars — transform:scaleY, no layout reflow */}
      <WaveformBars
        frame={frame}
        redMix={redMix}
        amplitude={amplitude}
        centerY={waveformCenterY}
        width={width}
      />

      {/* Layer 4: Kinetic Typography */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width,
          height: safeContentHeight,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {/* Phrase 1 */}
        <div
          style={{
            opacity: phrase1Opacity,
            textAlign: "center",
            position: "absolute",
            padding: "0 120px",
          }}
        >
          <div>
            {phrase1Words.slice(0, 2).map((word, i) => (
              <KineticWord
                key={`p1a-${i}`}
                word={word}
                delay={i * 5}
                frame={frame}
                fps={fps}
                color={TEXT_PRIMARY}
                size={112}
                weight={800}
              />
            ))}
          </div>
          <div>
            {phrase1Words.slice(2).map((word, i) => (
              <KineticWord
                key={`p1b-${i}`}
                word={word}
                delay={10 + i * 5}
                frame={frame}
                fps={fps}
                color={RED}
                size={112}
                weight={800}
              />
            ))}
          </div>
        </div>

        {/* Phrase 2 */}
        <div
          style={{
            opacity: phrase2Opacity,
            textAlign: "center",
            position: "absolute",
            padding: "0 120px",
          }}
        >
          <div>
            {phrase2Words.slice(0, 3).map((word, i) => (
              <KineticWord
                key={`p2a-${i}`}
                word={word}
                delay={PHRASE2_START_FRAME + i * 4}
                frame={frame}
                fps={fps}
                color={TEXT_PRIMARY}
                size={100}
                weight={700}
              />
            ))}
          </div>
          <div>
            {phrase2Words.slice(3).map((word, i) => (
              <KineticWord
                key={`p2b-${i}`}
                word={word}
                delay={PHRASE2_START_FRAME + 12 + i * 4}
                frame={frame}
                fps={fps}
                color={RED}
                size={100}
                weight={700}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Layer 5: Accent line — grows left→right via width (no layout impact at single px height) */}
      <div
        style={{
          position: "absolute",
          bottom: 148,
          left: "50%",
          transform: "translateX(-50%)",
          width: accentW,
          height: 2,
          backgroundColor: accentColor,
          borderRadius: 1,
          opacity: 0.55,
        }}
      />

      {/* Layer 6: Subtitles */}
      <SubtitleOverlay subtitles={SUBTITLES_SCENE1} fps={fps} />
    </div>
  );
};
