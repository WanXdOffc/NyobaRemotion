import React from "react";
import {
  Audio,
  interpolate,
  Loop,
  OffthreadVideo,
  Sequence,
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

// Phrase split
const PHRASE2_START_SEC = 3.3;
const PHRASE2_START_FRAME = Math.round(PHRASE2_START_SEC * FPS);

// Waveform: 28 bars, anchored BELOW text, above subtitle area
const BAR_COUNT = 28;
const BAR_W = 12;
const BAR_GAP = 9;
const MAX_BAR_H = 56; // compact row — not fullscreen behind text

// Scene total frames
const SCENE1_TOTAL_FRAMES = Math.ceil(SCENE_DURATIONS_SEC.scene1 * FPS);

/**
 * night_walk_bg.mp4 is 5.875s = 176.25 frames.
 * Scene 1 is 7.07s = 213 frames — video is shorter than the scene.
 * We loop the video with durationInFrames = ceil(5.875 * 30) = 177 so that
 * <Loop> repeats it seamlessly instead of showing a blank/checkered frame.
 */
const BG_VIDEO_FRAMES = Math.ceil(5.875 * FPS); // 177

/** Frames at the END of Scene 1 over which the dark fade-out overlay animates */
const FADE_OUT_FRAMES = 6;

// ─── Helpers ──────────────────────────────────────────────────
function pseudoNoise(idx: number, frame: number): number {
  const a = Math.sin(idx * 1.618033 + frame * 0.071) * 43758.5453;
  return a - Math.floor(a);
}

function barScale(idx: number, frame: number, amplitude: number): number {
  const t = idx / BAR_COUNT;
  const w1 = Math.sin(t * Math.PI * 2.5 + frame * 0.09) * 0.45;
  const w2 = Math.sin(t * Math.PI * 6.1 + frame * 0.13 + 0.8) * 0.25;
  const w3 = pseudoNoise(idx, frame) * 0.3;
  const raw = 0.12 + (w1 + w2 + w3) * 0.88;
  return Math.max(0.05, Math.min(1.0, raw)) * amplitude;
}

// Pre-parsed channels
const BLUE_RGB = { r: 0x3b, g: 0x82, b: 0xf6 };
const RED_RGB  = { r: 0xef, g: 0x44, b: 0x44 };

function mixColor(t: number): string {
  const r = Math.round(BLUE_RGB.r + (RED_RGB.r - BLUE_RGB.r) * t);
  const g = Math.round(BLUE_RGB.g + (RED_RGB.g - BLUE_RGB.g) * t);
  const b = Math.round(BLUE_RGB.b + (RED_RGB.b - BLUE_RGB.b) * t);
  return `rgb(${r},${g},${b})`;
}

// ─── BackgroundGrid ──────────────────────────────────────────
/** Memoized — renders once, never touched during playback */
const BackgroundGrid = React.memo<{ width: number; height: number }>(
  ({ width, height }) => {
    const cols = 18;
    const rows = 10;
    const cellW = width / cols;
    const cellH = height / rows;
    return (
      <svg
        style={{ position: "absolute", top: 0, left: 0, opacity: 0.055, pointerEvents: "none" }}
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

// ─── WaveformRow ─────────────────────────────────────────────
/**
 * Compact horizontal waveform row — sits BELOW the main text, ABOVE subtitles.
 * Bars animate via transform:scaleY (GPU, zero layout reflow).
 */
const WaveformRow: React.FC<{
  frame: number;
  redMix: number;
  amplitude: number;
}> = ({ frame, redMix, amplitude }) => {
  const totalW = BAR_COUNT * (BAR_W + BAR_GAP) - BAR_GAP;
  const barColor = mixColor(redMix);

  // Row fade-in
  const rowOpacity = interpolate(frame, [0, 20], [0, 1], {
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: BAR_GAP,
        width: totalW,
        height: MAX_BAR_H,
        opacity: rowOpacity,
      }}
    >
      {Array.from({ length: BAR_COUNT }, (_, i) => {
        const scale = barScale(i, frame, amplitude);
        return (
          <div
            key={i}
            style={{
              width: BAR_W,
              height: MAX_BAR_H,
              borderRadius: 4,
              backgroundColor: barColor,
              transform: `scaleY(${scale})`,
              transformOrigin: "center center",
              opacity: 0.75 + redMix * 0.15,
              willChange: "transform",
              flexShrink: 0,
            }}
          />
        );
      })}
    </div>
  );
};

// ─── KineticWord ─────────────────────────────────────────────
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
        transform: `translateY(${translateY}px) scale(${scale})`,
        opacity,
        color,
        fontSize: size,
        fontWeight: weight,
        fontFamily: "'Inter', 'Plus Jakarta Sans', sans-serif",
        letterSpacing: "-0.03em",
        lineHeight: 1.1,
        marginRight: "0.22em",
        willChange: "transform, opacity",
      }}
    >
      {word}
    </span>
  );
};

// ─── Scene1Hook ──────────────────────────────────────────────
export const Scene1Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  // ── Blue → Red transition ──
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

  // ── Scene fade-in only (fade-out handled by dedicated overlay below) ──
  const sceneOpacity = interpolate(frame, [0, 8], [0, 1], {
    extrapolateRight: "clamp",
  });

  // ── Dedicated dark fade-out overlay opacity (last FADE_OUT_FRAMES frames) ──
  // Goes from 0 → 1, covering entire scene including subtitles.
  // This ensures a clean dark-to-dark transition into Scene 2 with no
  // transparency bleed-through on the checkerboard canvas.
  const fadeOutOverlayOpacity = interpolate(
    frame,
    [SCENE1_TOTAL_FRAMES - FADE_OUT_FRAMES, SCENE1_TOTAL_FRAMES - 1],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // ── Background video: very slow zoom 1.0 → 1.06 ──
  const bgScale = interpolate(frame, [0, SCENE1_TOTAL_FRAMES], [1.0, 1.06], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // ── Kinetic text ──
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

  // ── Accent color ──
  const accentColor = redMix > 0.5 ? RED : BLUE;

  // ── Layout heights ──
  // Safe content zone above subtitle area (bottom:40 + ~90px pill = ~130px clearance)
  // Typography block: vertically centered in upper 60% of screen
  // Waveform row: sits at ~68% height mark
  const typoCenterY = height * 0.40; // text visual center
  const waveformY = height * 0.66;   // compact waveform row top
  const subtitleSafeBottom = 160;    // keep everything above this

  return (
    <div
      style={{
        width,
        height,
        backgroundColor: BG,
        position: "relative",
        overflow: "hidden",
        opacity: sceneOpacity,
      }}
    >
      {/* ── Narration ── */}
      <Audio src={staticFile("audio/01_hook.mp3")} volume={1.0} />

      {/* ── SFX: Alert chime right as "Sudden danger." springs in (frame 10) ── */}
      <Sequence from={10} durationInFrames={45}>
        <Audio src={staticFile("SFX/alert.mp3")} volume={0.22} />
      </Sequence>

      {/* ══ LAYER 0: Background video — looped so it never runs out ══
           night_walk_bg.mp4 = 5.875s (177 frames). Scene 1 = 7.07s (213 frames).
           <Loop durationInFrames={177}> repeats the clip seamlessly. */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `scale(${bgScale})`,
          transformOrigin: "center center",
          willChange: "transform",
        }}
      >
        <Loop durationInFrames={BG_VIDEO_FRAMES}>
          <OffthreadVideo
            src={staticFile("demo/night_walk_bg.mp4")}
            muted
            style={{
              objectFit: "cover",
              width: "100%",
              height: "100%",
              display: "block",
            }}
          />
        </Loop>
      </div>

      {/* ══ LAYER 1: Dark navy overlay — keeps text super-contrast ══ */}
      {/* Base vignette: uniform dark overlay */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: "rgba(11, 17, 32, 0.62)",
        }}
      />
      {/* Bottom gradient: extra dark near subtitle area */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: 320,
          background:
            "linear-gradient(to top, rgba(11,17,32,0.92) 0%, rgba(11,17,32,0.0) 100%)",
        }}
      />
      {/* Top gradient: subtle vignette top */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 160,
          background:
            "linear-gradient(to bottom, rgba(11,17,32,0.55) 0%, rgba(11,17,32,0.0) 100%)",
        }}
      />

      {/* ══ LAYER 2: Grid (memoized, never re-renders) ══ */}
      <BackgroundGrid width={width} height={height} />

      {/* ══ LAYER 3: Subtle radial glow — CSS gradient, no filter:blur ══ */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse 52% 40% at 50% ${Math.round(typoCenterY / height * 100)}%, ${redMix > 0.5 ? "rgba(239,68,68,0.18)" : "rgba(59,130,246,0.18)"} 0%, transparent 70%)`,
          pointerEvents: "none",
        }}
      />

      {/* ══ LAYER 4: Kinetic Typography — upper 40% of screen ══ */}
      <div
        style={{
          position: "absolute",
          top: typoCenterY - 140, // center block around typoCenterY
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {/* Phrase 1: "Quiet street. / Sudden danger." */}
        <div
          style={{
            opacity: phrase1Opacity,
            textAlign: "center",
            position: "absolute",
            left: 0,
            right: 0,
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

        {/* Phrase 2: "No time to / unlock your phone." */}
        <div
          style={{
            opacity: phrase2Opacity,
            textAlign: "center",
            position: "absolute",
            left: 0,
            right: 0,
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

      {/* ══ LAYER 5: Waveform row — below text, above subtitle safe zone ══ */}
      <div
        style={{
          position: "absolute",
          // Place waveform at waveformY, ensuring it stays above subtitleSafeBottom
          top: Math.min(waveformY, height - subtitleSafeBottom - MAX_BAR_H - 12),
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <WaveformRow
          frame={frame}
          redMix={redMix}
          amplitude={amplitude}
        />
      </div>

      {/* ══ LAYER 6: Thin accent line above waveform ══ */}
      <div
        style={{
          position: "absolute",
          top: Math.min(waveformY, height - subtitleSafeBottom - MAX_BAR_H - 12) - 14,
          left: "50%",
          transform: "translateX(-50%)",
          width: interpolate(frame, [0, 28], [0, 520], {
            extrapolateRight: "clamp",
          }),
          height: 1.5,
          backgroundColor: accentColor,
          borderRadius: 1,
          opacity: 0.5,
        }}
      />

      {/* ══ LAYER 7: Subtitles ══ */}
      <SubtitleOverlay
        subtitles={SUBTITLES_SCENE1}
        fps={fps}
      />

      {/* ══ LAYER 8: Dark fade-out overlay — covers EVERYTHING including subs ══
           Fades from opacity:0 → 1 over the last FADE_OUT_FRAMES (12) frames.
           Sits above all layers so transition to Scene 2 is clean dark-to-dark.
           Solid #0B1120 matches MainVideo's AbsoluteFill base and Scene 2 bg. */}
      {fadeOutOverlayOpacity > 0 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: "#0B1120",
            opacity: fadeOutOverlayOpacity,
            zIndex: 200,
            pointerEvents: "none",
          }}
        />
      )}
    </div>
  );
};
