import React from "react";
import {
  Audio,
  Img,
  interpolate,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { SCENE_FRAMES } from "../config/timing";
import { GROUP_PHOTO, SUBTITLES_SCENE2, TEAM, UNIVERSITY } from "../config/data";
import { BrandHeader } from "../components/BrandHeader";
import { SubtitleOverlay } from "../components/SubtitleOverlay";

// ─── Midnight-Navy Palette ───────────────────────────────────
const BG = "#0B1120";
const CARD_BG = "#111B2E";
const CARD_BORDER = "rgba(148, 163, 184, 0.18)";

const TEXT_PRIMARY = "#F8FAFC";
const TEXT_SECONDARY = "#CBD5E1";
const TEXT_MUTED = "#94A3B8";
const BLUE = "#3B82F6";
const BLUE_LIGHT = "#60A5FA";

const FONT_SANS = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";
const FONT_MONO =
  "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

// ─── Scene Timing (Total = 359 frames / 11.95s) ───────────────
// Babak 1 (0..130, ~36%): Group Photo & Brand Hero
// Babak 2 (130..359):     4 Editorial Portrait Cards
const SCENE2_TOTAL_FRAMES = SCENE_FRAMES.scene2;
const BABAK1_END = 130;

const CROSS_FADE = 6;
const FADE_IN_FRAMES = 6;
const FADE_OUT_FRAMES = 6;
const SAFE_BOTTOM_PX = 165;

const PORTRAIT_BASE_DELAY = 6; // relative to BABAK1_END
const PORTRAIT_STAGGER = 4;

function snappySpring(
  frame: number,
  delayFrames: number,
  fps: number,
  stiffness = 180,
  damping = 20
): number {
  return spring({
    frame: frame - delayFrames,
    fps,
    config: { damping, stiffness, mass: 0.9 },
  });
}

/** Static subtle grid lines (memoized) */
const StaticGrid = React.memo<{ width: number; height: number }>(
  ({ width, height }) => {
    const cols = 18;
    const rows = 10;
    const cellW = width / cols;
    const cellH = height / rows;
    return (
      <svg
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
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

// ─── BABAK 1 (0–130): Team Group Photo & Brand Hero ──────────
const Babak1GroupHero: React.FC<{ frame: number; fps: number }> = ({
  frame,
  fps,
}) => {
  const exitProgress = interpolate(
    frame,
    [BABAK1_END - CROSS_FADE, BABAK1_END],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const actOpacity = 1 - exitProgress;
  const exitScale = interpolate(exitProgress, [0, 1], [1.0, 0.97]);

  const entrySpring = snappySpring(frame, 2, fps, 170, 22);
  const entryScale = interpolate(entrySpring, [0, 1], [0.98, 1.0]);
  const entryY = interpolate(entrySpring, [0, 1], [16, 0]);

  // Smooth slow zoom-in on group photo (1.0 -> 1.05)
  const photoZoom = interpolate(frame, [0, BABAK1_END], [1.0, 1.05], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        opacity: actOpacity,
        transform: `scale(${exitScale})`,
        willChange: "transform, opacity",
      }}
    >
      {/* Framed Hero Banner (1640 x 620) — Left: Group Photo, Right: Brand Copy */}
      <div
        style={{
          width: 1640,
          height: 620,
          borderRadius: 16,
          overflow: "hidden",
          backgroundColor: CARD_BG,
          border: "1px solid rgba(148, 163, 184, 0.2)",
          display: "flex",
          position: "relative",
          boxShadow: "0 24px 60px rgba(0, 0, 0, 0.45)",
          transform: `translateY(${entryY}px) scale(${entryScale})`,
          willChange: "transform",
        }}
      >
        {/* Left Half: 4:5 Group Photo framed cleanly with zero face cutoff */}
        <div
          style={{
            width: 560,
            height: "100%",
            position: "relative",
            overflow: "hidden",
            flexShrink: 0,
          }}
        >
          <Img
            src={staticFile(GROUP_PHOTO)}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "center 45%",
              transform: `scale(${photoZoom})`,
              transformOrigin: "center center",
              display: "block",
              willChange: "transform",
            }}
          />

          {/* Subtle dark scrim from bottom + right edge blend into #111B2E */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(to top, rgba(11, 17, 32, 0.72) 0%, rgba(11, 17, 32, 0.15) 45%, rgba(11, 17, 32, 0.05) 100%)",
              pointerEvents: "none",
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(to right, rgba(17, 27, 46, 0) 65%, rgba(17, 27, 46, 1) 100%)",
              pointerEvents: "none",
            }}
          />
        </div>

        {/* Right Half: Crisp Brand & Case Typography */}
        <div
          style={{
            flex: 1,
            padding: "0 72px 0 44px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "flex-start",
          }}
        >
          <span
            style={{
              fontFamily: FONT_MONO,
              fontSize: 15,
              fontWeight: 600,
              color: BLUE_LIGHT,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
            }}
          >
            TEAM BRIMSTONE&nbsp;&nbsp;•&nbsp;&nbsp;{UNIVERSITY}
          </span>

          <h1
            style={{
              margin: "18px 0 0 0",
              fontFamily: FONT_SANS,
              fontSize: 82,
              fontWeight: 800,
              color: TEXT_PRIMARY,
              letterSpacing: "-0.03em",
              lineHeight: 1.02,
            }}
          >
            AuraSafe
          </h1>

          <p
            style={{
              margin: "18px 0 0 0",
              fontFamily: FONT_SANS,
              fontSize: 24,
              fontWeight: 400,
              color: TEXT_SECONDARY,
              lineHeight: 1.4,
            }}
          >
            AI-Powered Acoustic Emergency Network&nbsp;&nbsp;—&nbsp;&nbsp;Case 2
          </p>

          <div
            style={{
              marginTop: 30,
              width: 56,
              height: 2,
              backgroundColor: BLUE,
              borderRadius: 1,
            }}
          />

          <p
            style={{
              margin: "20px 0 0 0",
              fontFamily: FONT_SANS,
              fontSize: 19,
              fontWeight: 400,
              color: TEXT_MUTED,
            }}
          >
            Stronger Communities and Everyday Services
          </p>
        </div>
      </div>
    </div>
  );
};

// ─── BABAK 2 (130–359): 4 Editorial Portrait Cards ───────────
const Babak2EditorialPortraits: React.FC<{ frame: number; fps: number }> = ({
  frame,
  fps,
}) => {
  const localFrame = Math.max(0, frame - BABAK1_END);

  const actOpacity = interpolate(
    frame,
    [BABAK1_END - 2, BABAK1_END + CROSS_FADE],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Continuous camera drift across Babak 2
  const driftScale = interpolate(
    frame,
    [BABAK1_END, SCENE2_TOTAL_FRAMES],
    [1.0, 1.022],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const headerSpring = snappySpring(localFrame, 0, fps);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        padding: "20px 88px 0 88px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: 24,
        opacity: actOpacity,
        transform: `scale(${driftScale})`,
        transformOrigin: "center center",
        willChange: "transform, opacity",
      }}
    >
      {/* Compact Left-Aligned Section Title */}
      <div
        style={{
          opacity: interpolate(headerSpring, [0, 1], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          transform: `translateY(${interpolate(headerSpring, [0, 1], [14, 0])}px)`,
          willChange: "transform, opacity",
        }}
      >
        <h2
          style={{
            margin: 0,
            fontFamily: FONT_SANS,
            fontSize: 34,
            fontWeight: 700,
            color: TEXT_PRIMARY,
            letterSpacing: "-0.02em",
          }}
        >
          Meet Team Brimstone
        </h2>
        <p
          style={{
            margin: "6px 0 0 0",
            fontFamily: FONT_SANS,
            fontSize: 17,
            fontWeight: 400,
            color: TEXT_MUTED,
          }}
        >
          {UNIVERSITY}&nbsp;&nbsp;•&nbsp;&nbsp;Case 2: Stronger Communities
        </p>
      </div>

      {/* 4 Editorial Portrait Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 24,
        }}
      >
        {TEAM.map((member, idx) => {
          const cardDelay = PORTRAIT_BASE_DELAY + idx * PORTRAIT_STAGGER;
          const cardSpring = snappySpring(localFrame, cardDelay, fps, 180, 20);
          const cardOpacity = interpolate(cardSpring, [0, 1], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          const cardY = interpolate(cardSpring, [0, 1], [22, 0]);

          // Gentle zoom-in inside each portrait frame (1.0 -> 1.04)
          const photoZoom = interpolate(
            localFrame,
            [cardDelay, SCENE2_TOTAL_FRAMES - BABAK1_END],
            [1.0, 1.04],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
          );

          return (
            <div
              key={member.id}
              style={{
                height: 556,
                borderRadius: 14,
                overflow: "hidden",
                backgroundColor: CARD_BG,
                border: `1px solid ${CARD_BORDER}`,
                display: "flex",
                flexDirection: "column",
                opacity: cardOpacity,
                transform: `translateY(${cardY}px)`,
                boxShadow: "0 18px 40px rgba(0, 0, 0, 0.35)",
                willChange: "transform, opacity",
              }}
            >
              {/* Top ~68%: Portrait Photo */}
              <div
                style={{
                  height: "68%",
                  width: "100%",
                  overflow: "hidden",
                  position: "relative",
                  backgroundColor: "#0F172A",
                }}
              >
                <Img
                  src={staticFile(member.photo)}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    objectPosition: member.photoPosition ?? "center 18%",
                    transform: `scale(${photoZoom})`,
                    transformOrigin: "center top",
                    display: "block",
                    willChange: "transform",
                  }}
                />
              </div>

              {/* Bottom ~32%: Clean Info Footer (NO neon stripes, NO pills) */}
              <div
                style={{
                  height: "32%",
                  backgroundColor: CARD_BG,
                  padding: "18px 20px",
                  boxSizing: "border-box",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  textAlign: "left",
                }}
              >
                <div>
                  <div
                    style={{
                      fontFamily: FONT_SANS,
                      fontSize: 20,
                      fontWeight: 700,
                      color: TEXT_PRIMARY,
                      lineHeight: 1.28,
                      letterSpacing: "-0.015em",
                    }}
                  >
                    {member.name}
                  </div>

                  <div
                    style={{
                      marginTop: 6,
                      fontFamily: FONT_SANS,
                      fontSize: 15,
                      fontWeight: 500,
                      color: TEXT_SECONDARY,
                      lineHeight: 1.35,
                    }}
                  >
                    {member.role}
                  </div>
                </div>

                <div
                  style={{
                    fontFamily: FONT_MONO,
                    fontSize: 12.5,
                    fontWeight: 500,
                    color: BLUE_LIGHT,
                    letterSpacing: "0.02em",
                  }}
                >
                  {member.major}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─── Scene2Intro ──────────────────────────────────────────────
export const Scene2Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  const sceneOpacity = interpolate(frame, [0, FADE_IN_FRAMES], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const fadeOutOpacity = interpolate(
    frame,
    [SCENE2_TOTAL_FRAMES - FADE_OUT_FRAMES, SCENE2_TOTAL_FRAMES - 1],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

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

      {/* SFX: Whoosh at Scene start & Babak 2 transition */}
      <Sequence durationInFrames={32}>
        <Audio src={staticFile("SFX/woosh.mp3")} trimBefore={3} volume={0.22} />
      </Sequence>
      <Sequence from={BABAK1_END - 2} durationInFrames={32}>
        <Audio src={staticFile("SFX/woosh.mp3")} trimBefore={3} volume={0.2} />
      </Sequence>

      {/* SFX: Subtle staggered pop on the 4 portrait cards in Babak 2 */}
      {TEAM.map((member, idx) => (
        <Sequence
          key={`sfx-${member.id}`}
          from={BABAK1_END + PORTRAIT_BASE_DELAY + idx * PORTRAIT_STAGGER}
          durationInFrames={15}
        >
          <Audio src={staticFile("SFX/pop.mp3")} volume={0.10} />
        </Sequence>
      ))}

      {/* Static subtle radial glow */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 65% 48% at 50% 24%, rgba(30, 58, 138, 0.24) 0%, transparent 72%)",
          pointerEvents: "none",
        }}
      />

      {/* Static grid */}
      <StaticGrid width={width} height={height} />

      {/* Safe workspace above bottom: 165px */}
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
        <BrandHeader signalColor={BLUE} />

        {/* 2 Dynamic Acts */}
        <div style={{ flex: 1, position: "relative" }}>
          {frame <= BABAK1_END + 2 && (
            <Babak1GroupHero frame={frame} fps={fps} />
          )}

          {frame >= BABAK1_END - 4 && (
            <Babak2EditorialPortraits frame={frame} fps={fps} />
          )}
        </div>
      </div>

      {/* Subtitles */}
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
