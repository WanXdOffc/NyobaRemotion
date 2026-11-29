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
import { SCENE_FRAMES } from "../config/timing";
import { SUBTITLES_SCENE3, SURVEY_ITEMS } from "../config/data";
import { BrandHeader } from "../components/BrandHeader";
import { SubtitleOverlay } from "../components/SubtitleOverlay";

// ─── Midnight-Navy Palette ───────────────────────────────────
const BG = "#0B1120";
const CARD_BG = "#111B2E";
const CARD_BORDER = "rgba(148, 163, 184, 0.16)";
const TRACK_BG = "#1E293B";

const TEXT_PRIMARY = "#F8FAFC";
const TEXT_SECONDARY = "#CBD5E1";
const TEXT_MUTED = "#94A3B8";
const TEXT_SUBLABEL = "#64748B";

const BLUE = "#3B82F6";
const CYAN = "#38BDF8";
const RED = "#EF4444";
const RED_LIGHT = "#F87171";
const EMERALD = "#10B981";

const FONT_SANS = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";
const FONT_MONO =
  "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

// ─── Scene Timing ────────────────────────────────────────────
// SCENE_FRAMES.scene3 = 952 frames (31.71s @ 30fps)
// Audio transitions into "AuraSafe bridges night commuters and Linmas guards."
// during the 18.75s–19.37s pause -> SPLIT_FRAME = 573 (19.1s)
const SCENE3_TOTAL_FRAMES = SCENE_FRAMES.scene3;
const SPLIT_FRAME = 573;

const FADE_IN_FRAMES = 6;
const FADE_OUT_FRAMES = 6;
const ACT_TRANSITION_FRAMES = 6;

// Act 1 animation offsets
const ACT1_LEFT_START = 3;
const ACT1_HIGHLIGHT_START = 12;
const BAR_BASE_START = 16;
const BAR_STAGGER = 6;

// Act 2 relative offsets (from SPLIT_FRAME)
const ACT2_HEADER_START = 0;
const ACT2_PANELS_START = 6;
const ACT2_LINE_START = 10;
const ACT2_LINE_END = 30;
const BENEFITS_BASE_START = 20;
const BENEFIT_STAGGER = 5;

const SAFE_BOTTOM_PX = 160;

const EXPECTED_BENEFITS = [
  {
    title: "100% On-Device Privacy",
    description:
      "Audio processed locally via TFLite. Zero recordings ever uploaded.",
  },
  {
    title: "Zero Cloud GPU Costs",
    description:
      "Lightweight architecture built to stay affordable for local RT/RW.",
  },
  {
    title: "Modernized Siskamling",
    description:
      "Turns passive neighborhood watch into fast, verified community aid.",
  },
];

function snappySpring(
  frame: number,
  delayFrames: number,
  fps: number,
  stiffness = 170
): number {
  return spring({
    frame: frame - delayFrames,
    fps,
    config: { damping: 24, stiffness, mass: 0.9 },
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

// ─── Act 1: Problem & Survey Evidence ────────────────────────
const SurveyBarRow: React.FC<{
  label: string;
  percentage: number;
  color: string;
  frame: number;
  fps: number;
  delayFrames: number;
}> = ({ label, percentage, color, frame, fps, delayFrames }) => {
  const rawProgress = snappySpring(frame, delayFrames, fps, 150);
  // Clamp numeric display & scaleX cleanly so percentages never overshoot
  const progress = Math.max(0, Math.min(1, rawProgress));
  const displayPct = (percentage * progress).toFixed(1);
  const targetScaleX = (percentage / 100) * progress;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
        }}
      >
        <span
          style={{
            fontFamily: FONT_SANS,
            fontSize: 18,
            fontWeight: 500,
            color: TEXT_SECONDARY,
          }}
        >
          {label}
        </span>

        <span
          style={{
            fontFamily: FONT_SANS,
            fontSize: 20,
            fontWeight: 700,
            color: TEXT_PRIMARY,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {displayPct}%
        </span>
      </div>

      {/* Track */}
      <div
        style={{
          width: "100%",
          height: 12,
          backgroundColor: TRACK_BG,
          borderRadius: 4,
          overflow: "hidden",
        }}
      >
        {/* GPU-composited bar fill via scaleX */}
        <div
          style={{
            width: "100%",
            height: "100%",
            backgroundColor: color,
            borderRadius: 4,
            transform: `scaleX(${targetScaleX})`,
            transformOrigin: "left center",
            willChange: "transform",
          }}
        />
      </div>
    </div>
  );
};

const Act1Problem: React.FC<{ frame: number; fps: number }> = ({
  frame,
  fps,
}) => {
  const act1Opacity = interpolate(
    frame,
    [SPLIT_FRAME - ACT_TRANSITION_FRAMES, SPLIT_FRAME],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Continuous camera drift across Act 1
  const driftScale = interpolate(frame, [0, SPLIT_FRAME], [1.0, 1.022], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const leftProgress = snappySpring(frame, ACT1_LEFT_START, fps);
  const leftOpacity = interpolate(leftProgress, [0, 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const leftY = interpolate(leftProgress, [0, 1], [18, 0]);
  const leftScale = interpolate(leftProgress, [0, 1], [0.98, 1.0]);

  const boxProgress = snappySpring(frame, ACT1_HIGHLIGHT_START, fps, 160);
  const boxOpacity = interpolate(boxProgress, [0, 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const boxY = interpolate(boxProgress, [0, 1], [16, 0]);
  const heroPct = (82.4 * Math.max(0, Math.min(1, boxProgress))).toFixed(1);

  const rightProgress = snappySpring(frame, ACT1_LEFT_START + 4, fps);
  const rightY = interpolate(rightProgress, [0, 1], [18, 0]);
  const rightScale = interpolate(rightProgress, [0, 1], [0.98, 1.0]);

  const riskItems = SURVEY_ITEMS.filter((item) => item.group === "risk");
  const barrierItems = SURVEY_ITEMS.filter((item) => item.group === "barrier");

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        padding: "0 88px",
        display: "flex",
        alignItems: "center",
        gap: 64,
        opacity: act1Opacity,
        transform: `scale(${driftScale})`,
        transformOrigin: "center center",
        willChange: "transform, opacity",
      }}
    >
      {/* Left Column (~38%) */}
      <div
        style={{
          flex: 38,
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          opacity: leftOpacity,
          transform: `translateY(${leftY}px) scale(${leftScale})`,
          willChange: "transform, opacity",
        }}
      >
        <span
          style={{
            fontFamily: FONT_MONO,
            fontSize: 14,
            fontWeight: 600,
            color: RED,
            letterSpacing: "0.1em",
          }}
        >
          01&nbsp;&nbsp;/&nbsp;&nbsp;THE PROBLEM
        </span>

        <h2
          style={{
            margin: "14px 0 0 0",
            fontFamily: FONT_SANS,
            fontSize: 52,
            fontWeight: 800,
            color: TEXT_PRIMARY,
            letterSpacing: "-0.03em",
            lineHeight: 1.15,
          }}
        >
          When panic strikes, manual reporting fails.
        </h2>

        <p
          style={{
            margin: "18px 0 0 0",
            fontFamily: FONT_SANS,
            fontSize: 20,
            fontWeight: 400,
            color: TEXT_MUTED,
            lineHeight: 1.5,
          }}
        >
          Neighborhood Safety Survey (n = 34 local residents &amp; students, Nov
          2026)
        </p>

        {/* Clean Highlight Box */}
        <div
          style={{
            marginTop: 32,
            width: "100%",
            boxSizing: "border-box",
            backgroundColor: CARD_BG,
            border: `1px solid ${CARD_BORDER}`,
            borderLeft: `4px solid ${RED}`,
            borderRadius: 8,
            padding: "20px 24px",
            opacity: boxOpacity,
            transform: `translateY(${boxY}px)`,
            willChange: "transform, opacity",
          }}
        >
          <div
            style={{
              fontFamily: FONT_SANS,
              fontSize: 48,
              fontWeight: 700,
              color: TEXT_PRIMARY,
              fontVariantNumeric: "tabular-nums",
              lineHeight: 1.05,
              letterSpacing: "-0.02em",
            }}
          >
            {heroPct}%
          </div>
          <div
            style={{
              marginTop: 8,
              fontFamily: FONT_SANS,
              fontSize: 17,
              fontWeight: 400,
              color: TEXT_SECONDARY,
              lineHeight: 1.4,
            }}
          >
            of respondents face barriers when reporting emergencies
          </div>
        </div>
      </div>

      {/* Right Column (~62%) — Grouped Horizontal Bar Chart */}
      <div
        style={{
          flex: 62,
          backgroundColor: CARD_BG,
          border: `1px solid ${CARD_BORDER}`,
          borderRadius: 12,
          padding: "34px 38px",
          display: "flex",
          flexDirection: "column",
          gap: 30,
          transform: `translateY(${rightY}px) scale(${rightScale})`,
          willChange: "transform",
        }}
      >
        {/* Group 1: Perceived High-Risk Areas */}
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              fontFamily: FONT_MONO,
              fontSize: 13,
              fontWeight: 600,
              color: TEXT_SUBLABEL,
              letterSpacing: "0.1em",
            }}
          >
            PERCEIVED HIGH-RISK AREAS
          </div>
          {riskItems.map((item, idx) => (
            <SurveyBarRow
              key={item.label}
              label={item.label}
              percentage={item.percentage}
              color={item.color}
              frame={frame}
              fps={fps}
              delayFrames={BAR_BASE_START + idx * BAR_STAGGER}
            />
          ))}
        </div>

        <div
          style={{
            height: 1,
            backgroundColor: "rgba(148, 163, 184, 0.12)",
          }}
        />

        {/* Group 2: Reporting Barriers */}
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              fontFamily: FONT_MONO,
              fontSize: 13,
              fontWeight: 600,
              color: TEXT_SUBLABEL,
              letterSpacing: "0.1em",
            }}
          >
            REPORTING BARRIERS
          </div>
          {barrierItems.map((item, idx) => (
            <SurveyBarRow
              key={item.label}
              label={item.label}
              percentage={item.percentage}
              color={item.color}
              frame={frame}
              fps={fps}
              delayFrames={BAR_BASE_START + (idx + 2) * BAR_STAGGER}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

// ─── Act 2: Target Users, Solution & Benefits ────────────────
const Act2Solution: React.FC<{ frame: number; fps: number }> = ({
  frame,
  fps,
}) => {
  const localFrame = Math.max(0, frame - SPLIT_FRAME);

  const act2Opacity = interpolate(
    frame,
    [SPLIT_FRAME, SPLIT_FRAME + ACT_TRANSITION_FRAMES],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Continuous camera drift across Act 2
  const driftScale = interpolate(
    frame,
    [SPLIT_FRAME, SCENE3_TOTAL_FRAMES],
    [1.0, 1.022],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const headerProgress = snappySpring(localFrame, ACT2_HEADER_START, fps);
  const headerY = interpolate(headerProgress, [0, 1], [18, 0]);
  const headerScale = interpolate(headerProgress, [0, 1], [0.98, 1.0]);

  const panelProgress = snappySpring(localFrame, ACT2_PANELS_START, fps);
  const panelOpacity = interpolate(panelProgress, [0, 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const panelY = interpolate(panelProgress, [0, 1], [18, 0]);
  const panelScale = interpolate(panelProgress, [0, 1], [0.98, 1.0]);

  // Progressive SVG bridge line draw
  const lineLength = 300;
  const lineDraw = interpolate(
    localFrame,
    [ACT2_LINE_START, ACT2_LINE_END],
    [lineLength, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const nodeOpacity = interpolate(
    localFrame,
    [ACT2_LINE_START + 4, ACT2_LINE_START + 14],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Continuous streaming data packets (frame % 45)
  const flowPhase1 = (localFrame % 45) / 45;
  const flowPhase2 = ((localFrame + 22) % 45) / 45;
  const packetX1 = interpolate(flowPhase1, [0, 1], [6, 294]);
  const packetX2 = interpolate(flowPhase2, [0, 1], [6, 294]);
  const packetAlpha1 = interpolate(flowPhase1, [0, 0.15, 0.85, 1], [0, 1, 1, 0]);
  const packetAlpha2 = interpolate(flowPhase2, [0, 0.15, 0.85, 1], [0, 1, 1, 0]);
  const dashOffset = -(localFrame * 1.1);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        padding: "0 88px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: 32,
        opacity: act2Opacity,
        transform: `scale(${driftScale})`,
        transformOrigin: "center center",
        willChange: "transform, opacity",
      }}
    >
      {/* Top Header of Act 2 */}
      <div
        style={{
          opacity: interpolate(headerProgress, [0, 1], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          transform: `translateY(${headerY}px) scale(${headerScale})`,
          willChange: "transform, opacity",
        }}
      >
        <div
          style={{
            fontFamily: FONT_MONO,
            fontSize: 14,
            fontWeight: 600,
            color: CYAN,
            letterSpacing: "0.1em",
          }}
        >
          02&nbsp;&nbsp;/&nbsp;&nbsp;TARGET USERS &amp; SOLUTION
        </div>
        <h2
          style={{
            margin: "10px 0 0 0",
            fontFamily: FONT_SANS,
            fontSize: 42,
            fontWeight: 700,
            color: TEXT_PRIMARY,
            letterSpacing: "-0.025em",
            lineHeight: 1.2,
          }}
        >
          Connecting Night Commuters &amp; Local Guards in Real Time
        </h2>
      </div>

      {/* Middle Row: 3-Column User Bridge */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 300px 1fr",
          alignItems: "center",
          gap: 20,
          opacity: panelOpacity,
          transform: `translateY(${panelY}px) scale(${panelScale})`,
          willChange: "transform, opacity",
        }}
      >
        {/* Left Panel: Primary Users */}
        <div
          style={{
            position: "relative",
            overflow: "hidden",
            backgroundColor: CARD_BG,
            border: `1px solid ${CARD_BORDER}`,
            borderRadius: 12,
            padding: "28px 30px",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: 3,
              backgroundColor: BLUE,
            }}
          />
          <div
            style={{
              fontFamily: FONT_MONO,
              fontSize: 12.5,
              fontWeight: 600,
              color: "#60A5FA",
              letterSpacing: "0.1em",
            }}
          >
            PRIMARY USERS
          </div>
          <div
            style={{
              marginTop: 10,
              fontFamily: FONT_SANS,
              fontSize: 24,
              fontWeight: 700,
              color: TEXT_PRIMARY,
              letterSpacing: "-0.015em",
            }}
          >
            Night Commuters
          </div>
          <div
            style={{
              marginTop: 10,
              fontFamily: FONT_SANS,
              fontSize: 16.5,
              fontWeight: 400,
              color: TEXT_SECONDARY,
              lineHeight: 1.5,
            }}
          >
            Residents &amp; students on quiet streets who cannot safely unlock
            their phones during sudden danger.
          </div>
        </div>

        {/* Center Connector: Progressive SVG Line + Continuous Flowing Data Pulses */}
        <div
          style={{
            position: "relative",
            height: 110,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {/* SVG Line + Streaming Packets */}
          <svg
            width={300}
            height={24}
            viewBox="0 0 300 24"
            style={{ position: "absolute", top: 28, left: 0 }}
          >
            <line
              x1={0}
              y1={12}
              x2={300}
              y2={12}
              stroke="rgba(148, 163, 184, 0.2)"
              strokeWidth={2}
            />
            <line
              x1={0}
              y1={12}
              x2={300}
              y2={12}
              stroke={CYAN}
              strokeWidth={2}
              strokeDasharray={lineLength}
              strokeDashoffset={lineDraw}
            />
            {/* Animated dashed stream overlay */}
            <line
              x1={0}
              y1={12}
              x2={300}
              y2={12}
              stroke="#93C5FD"
              strokeWidth={1.5}
              strokeDasharray="6 10"
              strokeDashoffset={dashOffset}
              opacity={nodeOpacity * 0.65}
            />
            {/* Streaming light pulses */}
            <circle
              cx={packetX1}
              cy={12}
              r={4}
              fill={CYAN}
              opacity={nodeOpacity * packetAlpha1}
            />
            <circle
              cx={packetX2}
              cy={12}
              r={3.5}
              fill={TEXT_PRIMARY}
              opacity={nodeOpacity * packetAlpha2 * 0.9}
            />
            {/* Endpoints */}
            <circle cx={4} cy={12} r={4} fill={BLUE} opacity={nodeOpacity} />
            <circle cx={296} cy={12} r={4} fill={RED} opacity={nodeOpacity} />
          </svg>

          {/* Center Node */}
          <div
            style={{
              position: "relative",
              zIndex: 2,
              backgroundColor: BG,
              border: "1px solid rgba(56, 189, 248, 0.45)",
              borderRadius: 6,
              padding: "8px 18px",
              opacity: nodeOpacity,
            }}
          >
            <span
              style={{
                fontFamily: FONT_MONO,
                fontSize: 15,
                fontWeight: 700,
                color: TEXT_PRIMARY,
                letterSpacing: "0.14em",
              }}
            >
              AURASAFE
            </span>
          </div>

          <span
            style={{
              marginTop: 12,
              fontFamily: FONT_MONO,
              fontSize: 12,
              fontWeight: 500,
              color: CYAN,
              letterSpacing: "0.08em",
              opacity: nodeOpacity,
            }}
          >
            ON-DEVICE AUDIO + GPS
          </span>
        </div>

        {/* Right Panel: Secondary Users */}
        <div
          style={{
            position: "relative",
            overflow: "hidden",
            backgroundColor: CARD_BG,
            border: `1px solid ${CARD_BORDER}`,
            borderRadius: 12,
            padding: "28px 30px",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: 3,
              backgroundColor: RED,
            }}
          />
          <div
            style={{
              fontFamily: FONT_MONO,
              fontSize: 12.5,
              fontWeight: 600,
              color: RED_LIGHT,
              letterSpacing: "0.1em",
            }}
          >
            SECONDARY USERS
          </div>
          <div
            style={{
              marginTop: 10,
              fontFamily: FONT_SANS,
              fontSize: 24,
              fontWeight: 700,
              color: TEXT_PRIMARY,
              letterSpacing: "-0.015em",
            }}
          >
            Linmas / RT-RW Guards
          </div>
          <div
            style={{
              marginTop: 10,
              fontFamily: FONT_SANS,
              fontSize: 16.5,
              fontWeight: 400,
              color: TEXT_SECONDARY,
              lineHeight: 1.5,
            }}
          >
            Local security personnel who verify live GPS alerts before notifying
            nearby citizens.
          </div>
        </div>
      </div>

      {/* Bottom Row: 3 Expected Benefits */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: 24,
        }}
      >
        {EXPECTED_BENEFITS.map((benefit, idx) => {
          const cardProgress = snappySpring(
            localFrame,
            BENEFITS_BASE_START + idx * BENEFIT_STAGGER,
            fps
          );
          const cardOpacity = interpolate(cardProgress, [0, 1], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          const cardY = interpolate(cardProgress, [0, 1], [18, 0]);
          const cardScale = interpolate(cardProgress, [0, 1], [0.98, 1.0]);

          return (
            <div
              key={benefit.title}
              style={{
                position: "relative",
                overflow: "hidden",
                backgroundColor: CARD_BG,
                border: `1px solid ${CARD_BORDER}`,
                borderRadius: 12,
                padding: "24px 26px",
                opacity: cardOpacity,
                transform: `translateY(${cardY}px) scale(${cardScale})`,
                willChange: "transform, opacity",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  height: 2,
                  backgroundColor: EMERALD,
                }}
              />
              <div
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: 20,
                  fontWeight: 700,
                  color: TEXT_PRIMARY,
                  letterSpacing: "-0.015em",
                }}
              >
                {benefit.title}
              </div>
              <div
                style={{
                  marginTop: 8,
                  fontFamily: FONT_SANS,
                  fontSize: 15.5,
                  fontWeight: 400,
                  color: TEXT_MUTED,
                  lineHeight: 1.48,
                }}
              >
                {benefit.description}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─── Scene3ProblemSolution ───────────────────────────────────
export const Scene3ProblemSolution: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  const sceneOpacity = interpolate(frame, [0, FADE_IN_FRAMES], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const fadeOutOpacity = interpolate(
    frame,
    [SCENE3_TOTAL_FRAMES - FADE_OUT_FRAMES, SCENE3_TOTAL_FRAMES - 1],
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
      <Audio src={staticFile("audio/03_problem_solution.mp3")} volume={1.0} />

      {/* SFX: Whoosh at Scene start & Act 2 split */}
      <Sequence durationInFrames={32}>
        <Audio src={staticFile("SFX/woosh.mp3")} trimBefore={3} volume={0.22} />
      </Sequence>
      <Sequence from={SPLIT_FRAME} durationInFrames={32}>
        <Audio src={staticFile("SFX/woosh.mp3")} trimBefore={3} volume={0.22} />
      </Sequence>

      {/* SFX: Subtle staggered pops as survey bars start filling */}
      {SURVEY_ITEMS.map((item, idx) => (
        <Sequence
          key={`sfx-bar-${item.label}`}
          from={BAR_BASE_START + idx * BAR_STAGGER}
          durationInFrames={15}
        >
          <Audio src={staticFile("SFX/pop.mp3")} volume={0.10} />
        </Sequence>
      ))}

      {/* Static radial gradient */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 65% 48% at 50% 24%, rgba(30, 58, 138, 0.24) 0%, transparent 72%)",
          pointerEvents: "none",
        }}
      />

      {/* Static subtle grid */}
      <StaticGrid width={width} height={height} />

      {/* Safe workspace above bottom: 160px */}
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

        {/* Work area */}
        <div style={{ flex: 1, position: "relative" }}>
          {frame <= SPLIT_FRAME + 2 && (
            <Act1Problem frame={frame} fps={fps} />
          )}

          {frame >= SPLIT_FRAME - 2 && (
            <Act2Solution frame={frame} fps={fps} />
          )}
        </div>
      </div>

      {/* Subtitles (rock solid) */}
      <SubtitleOverlay subtitles={SUBTITLES_SCENE3} fps={fps} />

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
