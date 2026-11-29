import React from "react";
import {
  Audio,
  interpolate,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { FPS, SCENE_DURATIONS_SEC } from "../config/timing";
import { SUBTITLES_SCENE2, TEAM, UNIVERSITY } from "../config/data";
import { BrandHeader } from "../components/BrandHeader";
import { SubtitleOverlay } from "../components/SubtitleOverlay";

// ─── Midnight-Navy Palette ───────────────────────────────────
const BG = "#0B1120";
const CARD_BG = "#111B2E";
const CARD_BORDER = "rgba(148, 163, 184, 0.16)";
const CARD_DIVIDER = "rgba(148, 163, 184, 0.12)";
const CARD_ACCENT = "#3B82F6";

const TEXT_PRIMARY = "#F8FAFC";
const TEXT_SECONDARY = "#CBD5E1";
const TEXT_MUTED = "#94A3B8";
const TEXT_EYEBROW = "#60A5FA";
const TEXT_INDEX = "#64748B";
const TEXT_MAJOR = "#93C5FD";

const FONT_SANS = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";
const FONT_MONO =
  "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

// ─── Timing ──────────────────────────────────────────────────
const SCENE2_TOTAL_FRAMES = Math.ceil(SCENE_DURATIONS_SEC.scene2 * FPS);
const FADE_IN_FRAMES = 6;
const FADE_OUT_FRAMES = 6;

const HERO_START = 3;
const CARDS_BASE_START = 18;
const CARD_STAGGER = 5;

const SAFE_BOTTOM_PX = 160;

/** Snappy, modern spring helper */
function snappySpring(frame: number, delayFrames: number, fps: number): number {
  return spring({
    frame: frame - delayFrames,
    fps,
    config: { damping: 24, stiffness: 170, mass: 0.9 },
  });
}

/** Static subtle grid lines (memoized, painted once) */
const StaticGrid = React.memo<{ width: number; height: number }>(
  ({ width, height }) => {
    const cols = 18;
    const rows = 10;
    const cellW = width / cols;
    const cellH = height / rows;
    return (
      <svg
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
        }}
        width={width}
        height={height}
      >
        {Array.from({ length: cols + 1 }, (_, i) => (
          <line
            key={`v${i}`}
            x1={i * cellW}
            y1={0}
            x2={i * cellW}
            y2={height}
            stroke="rgba(148, 163, 184, 0.04)"
            strokeWidth={1}
          />
        ))}
        {Array.from({ length: rows + 1 }, (_, i) => (
          <line
            key={`h${i}`}
            x1={0}
            y1={i * cellH}
            x2={width}
            y2={i * cellH}
            stroke="rgba(148, 163, 184, 0.04)"
            strokeWidth={1}
          />
        ))}
      </svg>
    );
  }
);

export const Scene2Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  // Snappy 6-frame scene fade-in
  const sceneOpacity = interpolate(frame, [0, FADE_IN_FRAMES], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Dedicated #0B1120 fade-out overlay (last 6 frames)
  const fadeOutOpacity = interpolate(
    frame,
    [SCENE2_TOTAL_FRAMES - FADE_OUT_FRAMES, SCENE2_TOTAL_FRAMES - 1],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Continuous micro-motion: subtle camera drift 1.00 -> 1.022 on main content only
  const cameraDrift = interpolate(
    frame,
    [0, SCENE2_TOTAL_FRAMES],
    [1.0, 1.022],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Hero reveal with snappy push (translateY 18->0 + scale 0.98->1.0)
  const heroProgress = snappySpring(frame, HERO_START, fps);
  const heroOpacity = interpolate(heroProgress, [0, 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const heroTranslateY = interpolate(heroProgress, [0, 1], [18, 0]);
  const heroScale = interpolate(heroProgress, [0, 1], [0.98, 1.0]);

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
      {/* Narration */}
      <Audio src={staticFile("audio/02_intro.mp3")} volume={1.0} />

      {/* SFX: Transition whoosh at frame 0 */}
      <Sequence durationInFrames={32}>
        <Audio src={staticFile("SFX/woosh.mp3")} trimBefore={3} volume={0.22} />
      </Sequence>

      {/* SFX: Subtle staggered pop on the 4 team cards */}
      {TEAM.map((member, idx) => (
        <Sequence
          key={`sfx-${member.id}`}
          from={CARDS_BASE_START + idx * CARD_STAGGER}
          durationInFrames={15}
        >
          <Audio src={staticFile("SFX/pop.mp3")} volume={0.10} />
        </Sequence>
      ))}

      {/* Subtle static CSS radial glow at top-center */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 65% 48% at 50% 24%, rgba(30, 58, 138, 0.28) 0%, transparent 72%)",
          pointerEvents: "none",
        }}
      />

      {/* Subtle static grid */}
      <StaticGrid width={width} height={height} />

      {/* Main layout column — safely stops above bottom: 160px */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: SAFE_BOTTOM_PX,
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Top Bar (stays rock solid outside camera drift) */}
        <BrandHeader signalColor="#3B82F6" />

        {/* Centered Hero + 4-Column Typographic Grid with Subtle Camera Drift */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 52,
            transform: `scale(${cameraDrift})`,
            transformOrigin: "center center",
            willChange: "transform",
          }}
        >
          {/* ── Top-Center Hero ── */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              textAlign: "center",
              opacity: heroOpacity,
              transform: `translateY(${heroTranslateY}px) scale(${heroScale})`,
              willChange: "transform, opacity",
            }}
          >
            <span
              style={{
                fontFamily: FONT_MONO,
                fontSize: 15,
                fontWeight: 500,
                color: TEXT_EYEBROW,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                marginBottom: 14,
              }}
            >
              TEAM BRIMSTONE&nbsp;&nbsp;•&nbsp;&nbsp;{UNIVERSITY}
            </span>

            <h1
              style={{
                margin: 0,
                fontFamily: FONT_SANS,
                fontSize: 84,
                fontWeight: 800,
                color: TEXT_PRIMARY,
                letterSpacing: "-0.03em",
                lineHeight: 1.04,
              }}
            >
              AuraSafe
            </h1>

            <p
              style={{
                margin: "14px 0 0 0",
                fontFamily: FONT_SANS,
                fontSize: 26,
                fontWeight: 400,
                color: TEXT_SECONDARY,
                letterSpacing: "-0.01em",
              }}
            >
              AI-Powered Acoustic Emergency Network
            </p>

            <p
              style={{
                margin: "8px 0 0 0",
                fontFamily: FONT_SANS,
                fontSize: 18,
                fontWeight: 400,
                color: TEXT_MUTED,
              }}
            >
              Case 2: Stronger Communities and Everyday Services
            </p>
          </div>

          {/* ── Bottom-Center 4-Column Typographic Profile Grid ── */}
          <div
            style={{
              width: 1680,
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: 24,
              alignItems: "stretch",
            }}
          >
            {TEAM.map((member, idx) => {
              const cardProgress = snappySpring(
                frame,
                CARDS_BASE_START + idx * CARD_STAGGER,
                fps
              );
              const cardOpacity = interpolate(cardProgress, [0, 1], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              });
              const cardTranslateY = interpolate(
                cardProgress,
                [0, 1],
                [18, 0]
              );
              const cardScale = interpolate(cardProgress, [0, 1], [0.98, 1.0]);
              const indexLabel = String(idx + 1).padStart(2, "0");

              return (
                <div
                  key={member.id}
                  style={{
                    position: "relative",
                    overflow: "hidden",
                    backgroundColor: CARD_BG,
                    border: `1px solid ${CARD_BORDER}`,
                    borderRadius: 12,
                    padding: 28,
                    textAlign: "left",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: 24,
                    opacity: cardOpacity,
                    transform: `translateY(${cardTranslateY}px) scale(${cardScale})`,
                    willChange: "transform, opacity",
                  }}
                >
                  {/* Thin top accent bar */}
                  <div
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      right: 0,
                      height: 3,
                      backgroundColor: CARD_ACCENT,
                      opacity: 0.85,
                    }}
                  />

                  {/* Top + Middle */}
                  <div>
                    {/* Top row: sequence number + major */}
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 22,
                      }}
                    >
                      <span
                        style={{
                          fontFamily: FONT_MONO,
                          fontSize: 14,
                          fontWeight: 500,
                          color: TEXT_INDEX,
                        }}
                      >
                        {indexLabel}
                      </span>

                      <span
                        style={{
                          fontFamily: FONT_SANS,
                          fontSize: 13,
                          fontWeight: 500,
                          color: TEXT_MAJOR,
                        }}
                      >
                        {member.major}
                      </span>
                    </div>

                    {/* Full name & role */}
                    <div
                      style={{
                        fontFamily: FONT_SANS,
                        fontSize: 22,
                        fontWeight: 700,
                        color: TEXT_PRIMARY,
                        lineHeight: 1.3,
                        letterSpacing: "-0.015em",
                      }}
                    >
                      {member.name}
                    </div>

                    <div
                      style={{
                        marginTop: 8,
                        fontFamily: FONT_SANS,
                        fontSize: 16,
                        fontWeight: 400,
                        color: TEXT_SECONDARY,
                        lineHeight: 1.4,
                      }}
                    >
                      {member.role}
                    </div>
                  </div>

                  {/* Bottom footer: University */}
                  <div
                    style={{
                      borderTop: `1px solid ${CARD_DIVIDER}`,
                      paddingTop: 14,
                      fontFamily: FONT_SANS,
                      fontSize: 13,
                      fontWeight: 400,
                      color: TEXT_MUTED,
                    }}
                  >
                    {UNIVERSITY}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Subtitles (rock solid outside camera drift) */}
      <SubtitleOverlay subtitles={SUBTITLES_SCENE2} fps={fps} />

      {/* #0B1120 fade-out overlay (last 6 frames) */}
      {fadeOutOpacity > 0 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: BG,
            opacity: fadeOutOpacity,
            zIndex: 200,
            pointerEvents: "none",
          }}
        />
      )}
    </div>
  );
};
