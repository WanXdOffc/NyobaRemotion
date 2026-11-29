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
const BLUE_LIGHT = "#93C5FD";
const RED = "#EF4444";
const EMERALD = "#10B981";
const EMERALD_LIGHT = "#6EE7B7";

const FONT_SANS = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";
const FONT_MONO =
  "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

// ─── Scene Timing ────────────────────────────────────────────
// SCENE_FRAMES.scene3 = 952 frames (31.71s @ 30fps)
// Audio switches to "AuraSafe bridges night commuters and Linmas guards."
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

// Act 2 sequential pipeline schedule (relative to SPLIT_FRAME)
const ACT2_TITLE_START = 0;
const NODE1_START = 4;
const PATH1_START = 12;
const NODE2_START = 20;
const PATH2_START = 28;
const NODE3_START = 36;
const PILLARS_START = 44;
const PILLAR_STAGGER = 6;

const SAFE_BOTTOM_PX = 165;

function snappySpring(
  frame: number,
  delayFrames: number,
  fps: number,
  stiffness = 170,
  damping = 24
): number {
  return spring({
    frame: frame - delayFrames,
    fps,
    config: { damping, stiffness, mass: 0.9 },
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
  const rawProgress = snappySpring(frame, delayFrames, fps, 150, 24);
  const progress = Math.max(0, Math.min(1, rawProgress));
  const displayPct = (percentage * progress).toFixed(1);
  const targetScaleX = (percentage / 100) * progress;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          gap: 16,
        }}
      >
        <span
          style={{
            fontFamily: FONT_SANS,
            fontSize: 22,
            fontWeight: 500,
            color: TEXT_SECONDARY,
          }}
        >
          {label}
        </span>

        <span
          style={{
            fontFamily: FONT_SANS,
            fontSize: 26,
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
          height: 14,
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
      {/* Left Column (~38%) — Clean Bold Title without AI template tag */}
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
        <h2
          style={{
            margin: 0,
            fontFamily: FONT_SANS,
            fontSize: 50,
            fontWeight: 800,
            color: TEXT_PRIMARY,
            letterSpacing: "-0.03em",
            lineHeight: 1.15,
          }}
        >
          Why Manual Reporting Fails
        </h2>

        <p
          style={{
            margin: "16px 0 0 0",
            fontFamily: FONT_SANS,
            fontSize: 21,
            fontWeight: 400,
            color: TEXT_MUTED,
            lineHeight: 1.45,
          }}
        >
          Survey of 34 Residents &amp; Students
        </p>

        {/* Key Metric Callout */}
        <div
          style={{
            marginTop: 34,
            width: "100%",
            boxSizing: "border-box",
            backgroundColor: CARD_BG,
            border: `1px solid ${CARD_BORDER}`,
            borderLeft: `4px solid ${RED}`,
            borderRadius: 10,
            padding: "22px 26px",
            opacity: boxOpacity,
            transform: `translateY(${boxY}px)`,
            willChange: "transform, opacity",
          }}
        >
          <div
            style={{
              fontFamily: FONT_SANS,
              fontSize: 52,
              fontWeight: 800,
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
              marginTop: 10,
              fontFamily: FONT_SANS,
              fontSize: 18,
              fontWeight: 400,
              color: TEXT_SECONDARY,
              lineHeight: 1.4,
            }}
          >
            of respondents face barriers when reporting emergencies
          </div>
        </div>
      </div>

      {/* Right Column (~62%) — Larger Readable Horizontal Bar Chart */}
      <div
        style={{
          flex: 62,
          backgroundColor: CARD_BG,
          border: `1px solid ${CARD_BORDER}`,
          borderRadius: 12,
          padding: "36px 40px",
          display: "flex",
          flexDirection: "column",
          gap: 30,
          transform: `translateY(${rightY}px) scale(${rightScale})`,
          willChange: "transform",
        }}
      >
        {/* Group 1: Perceived High-Risk Areas */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              fontFamily: FONT_MONO,
              fontSize: 13.5,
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
            backgroundColor: "rgba(148, 163, 184, 0.14)",
          }}
        />

        {/* Group 2: Reporting Barriers */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              fontFamily: FONT_MONO,
              fontSize: 13.5,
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

// ─── Act 2 Node Icons & Benefit Pillar Icons ─────────────────

/** Node 1 Icon: Smartphone + 3 live pulsing acoustic wave arcs */
const PhoneWaveIcon: React.FC<{ localFrame: number }> = ({ localFrame }) => {
  const arc1Alpha = interpolate(
    Math.sin(localFrame * 0.18),
    [-1, 1],
    [0.3, 1.0]
  );
  const arc2Alpha = interpolate(
    Math.sin(localFrame * 0.18 - 0.9),
    [-1, 1],
    [0.25, 0.95]
  );
  const arc3Alpha = interpolate(
    Math.sin(localFrame * 0.18 - 1.8),
    [-1, 1],
    [0.2, 0.9]
  );

  return (
    <svg width={74} height={74} viewBox="0 0 74 74" fill="none">
      {/* Smartphone body */}
      <rect
        x={14}
        y={14}
        width={26}
        height={46}
        rx={5}
        stroke={TEXT_PRIMARY}
        strokeWidth={2.5}
        fill="#0F172A"
      />
      <line
        x1={23}
        y1={19}
        x2={31}
        y2={19}
        stroke={BLUE}
        strokeWidth={2}
        strokeLinecap="round"
      />
      <circle cx={27} cy={53} r={2} fill={TEXT_MUTED} />

      {/* 3 Pulsing Acoustic Arcs */}
      <path
        d="M46 28 A 12 12 0 0 1 46 46"
        stroke={BLUE}
        strokeWidth={2.8}
        strokeLinecap="round"
        opacity={arc1Alpha}
      />
      <path
        d="M52 22 A 20 20 0 0 1 52 52"
        stroke={CYAN}
        strokeWidth={2.8}
        strokeLinecap="round"
        opacity={arc2Alpha}
      />
      <path
        d="M58 16 A 28 28 0 0 1 58 58"
        stroke={BLUE_LIGHT}
        strokeWidth={2.5}
        strokeLinecap="round"
        opacity={arc3Alpha}
      />
    </svg>
  );
};

/** Node 2 Icon: Guard Shield/Monitor + blinking alert dot */
const LinmasMonitorIcon: React.FC<{ localFrame: number }> = ({
  localFrame,
}) => {
  const blinkAlpha = interpolate(
    Math.sin(localFrame * 0.32),
    [-1, 1],
    [0.3, 1.0]
  );

  return (
    <svg width={74} height={74} viewBox="0 0 74 74" fill="none">
      {/* Monitor frame */}
      <rect
        x={11}
        y={16}
        width={52}
        height={35}
        rx={5}
        stroke={TEXT_PRIMARY}
        strokeWidth={2.5}
        fill="#0F172A"
      />
      {/* Stand */}
      <line
        x1={37}
        y1={51}
        x2={37}
        y2={58}
        stroke={TEXT_PRIMARY}
        strokeWidth={2.5}
      />
      <line
        x1={26}
        y1={58}
        x2={48}
        y2={58}
        stroke={TEXT_PRIMARY}
        strokeWidth={2.5}
        strokeLinecap="round"
      />
      {/* Mini shield glyph inside monitor */}
      <path
        d="M37 23 L46 27 V34 C46 39.5 42 43.5 37 45 C32 43.5 28 39.5 28 34 V27 Z"
        stroke={RED}
        strokeWidth={2}
        fill="rgba(239, 68, 68, 0.16)"
      />
      {/* Blinking alert dot */}
      <circle cx={56} cy={22} r={4} fill={RED} opacity={blinkAlpha} />
    </svg>
  );
};

/** Node 3 Icon: Community Radar (3 connected points + expanding emerald ring) */
const CommunityRadarIcon: React.FC<{ localFrame: number }> = ({
  localFrame,
}) => {
  const cycle = (localFrame % 54) / 54;
  const ringScale = interpolate(cycle, [0, 1], [0.35, 1.1]);
  const ringAlpha = interpolate(cycle, [0, 0.65, 1], [0.85, 0.35, 0]);

  return (
    <div
      style={{
        position: "relative",
        width: 84,
        height: 84,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* Expanding radar ring */}
      <div
        style={{
          position: "absolute",
          width: 72,
          height: 72,
          borderRadius: "50%",
          border: `2px solid ${EMERALD}`,
          transform: `scale(${ringScale})`,
          opacity: ringAlpha,
          willChange: "transform, opacity",
        }}
      />

      <svg width={74} height={74} viewBox="0 0 74 74" fill="none">
        {/* Connection lines between 3 citizen nodes */}
        <line
          x1={37}
          y1={19}
          x2={20}
          y2={51}
          stroke={EMERALD}
          strokeWidth={2.2}
          opacity={0.75}
        />
        <line
          x1={37}
          y1={19}
          x2={54}
          y2={51}
          stroke={EMERALD}
          strokeWidth={2.2}
          opacity={0.75}
        />
        <line
          x1={20}
          y1={51}
          x2={54}
          y2={51}
          stroke={EMERALD}
          strokeWidth={2.2}
          opacity={0.75}
        />
        {/* 3 Citizen Dots */}
        <circle cx={37} cy={19} r={6} fill={EMERALD} stroke={TEXT_PRIMARY} strokeWidth={1.8} />
        <circle cx={20} cy={51} r={6} fill={EMERALD} stroke={TEXT_PRIMARY} strokeWidth={1.8} />
        <circle cx={54} cy={51} r={6} fill={EMERALD} stroke={TEXT_PRIMARY} strokeWidth={1.8} />
      </svg>
    </div>
  );
};

/** Clean Emerald Icons for Bottom Pillar Strip */
const LockIcon: React.FC = () => (
  <svg width={36} height={36} viewBox="0 0 36 36" fill="none" style={{ flexShrink: 0 }}>
    <rect x={8} y={16} width={20} height={15} rx={3} stroke={EMERALD} strokeWidth={2.4} />
    <path
      d="M12 16 V11 A 6 6 0 0 1 24 11 V16"
      stroke={EMERALD}
      strokeWidth={2.4}
      strokeLinecap="round"
    />
    <circle cx={18} cy={23.5} r={2} fill={EMERALD} />
  </svg>
);

const ChipIcon: React.FC = () => (
  <svg width={36} height={36} viewBox="0 0 36 36" fill="none" style={{ flexShrink: 0 }}>
    <rect x={10} y={10} width={16} height={16} rx={3} stroke={EMERALD} strokeWidth={2.4} />
    <rect x={15} y={15} width={6} height={6} rx={1} fill={EMERALD} />
    <line x1={14} y1={5} x2={14} y2={10} stroke={EMERALD} strokeWidth={2.2} strokeLinecap="round" />
    <line x1={22} y1={5} x2={22} y2={10} stroke={EMERALD} strokeWidth={2.2} strokeLinecap="round" />
    <line x1={14} y1={26} x2={14} y2={31} stroke={EMERALD} strokeWidth={2.2} strokeLinecap="round" />
    <line x1={22} y1={26} x2={22} y2={31} stroke={EMERALD} strokeWidth={2.2} strokeLinecap="round" />
    <line x1={5} y1={14} x2={10} y2={14} stroke={EMERALD} strokeWidth={2.2} strokeLinecap="round" />
    <line x1={5} y1={22} x2={10} y2={22} stroke={EMERALD} strokeWidth={2.2} strokeLinecap="round" />
    <line x1={26} y1={14} x2={31} y2={14} stroke={EMERALD} strokeWidth={2.2} strokeLinecap="round" />
    <line x1={26} y1={22} x2={31} y2={22} stroke={EMERALD} strokeWidth={2.2} strokeLinecap="round" />
  </svg>
);

const CommunityIcon: React.FC = () => (
  <svg width={36} height={36} viewBox="0 0 36 36" fill="none" style={{ flexShrink: 0 }}>
    <circle cx={18} cy={12} r={4.5} stroke={EMERALD} strokeWidth={2.3} />
    <path
      d="M9.5 29 C9.5 23.5 13 20.5 18 20.5 C23 20.5 26.5 23.5 26.5 29"
      stroke={EMERALD}
      strokeWidth={2.3}
      strokeLinecap="round"
    />
    <circle cx={8} cy={15} r={3} stroke={EMERALD} strokeWidth={2} opacity={0.75} />
    <circle cx={28} cy={15} r={3} stroke={EMERALD} strokeWidth={2} opacity={0.75} />
  </svg>
);

// ─── Animated Signal Path between Pipeline Nodes ─────────────
const AnimatedSignalPath: React.FC<{
  localFrame: number;
  startFrame: number;
  label: string;
  labelColor: string;
  trackColor: string;
  particleColors: [string, string, string];
}> = ({
  localFrame,
  startFrame,
  label,
  labelColor,
  trackColor,
  particleColors,
}) => {
  const pathWidth = 430;
  const drawProgress = interpolate(
    localFrame,
    [startFrame, startFrame + 16],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const strokeDashoffset = pathWidth * (1 - drawProgress);
  const labelOpacity = interpolate(
    localFrame,
    [startFrame + 3, startFrame + 12],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // 3 gliding particles evenly spaced in a 45-frame loop
  const particles = [0, 15, 30].map((offset, idx) => {
    const phase = ((localFrame + offset) % 45) / 45;
    const cx = interpolate(phase, [0, 1], [10, pathWidth - 18]);
    const alpha = interpolate(phase, [0, 0.14, 0.86, 1], [0, 1, 1, 0]);
    return {
      cx,
      alpha: alpha * drawProgress,
      color: particleColors[idx],
    };
  });

  return (
    <div
      style={{
        height: 140,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
      }}
    >
      {/* Clean Floating Label Above Track (NO box) */}
      <span
        style={{
          position: "absolute",
          top: 26,
          fontFamily: FONT_MONO,
          fontSize: 15,
          fontWeight: 600,
          color: labelColor,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          opacity: labelOpacity,
        }}
      >
        {label}
      </span>

      {/* Thick 3px SVG Signal Line + 3 Gliding Light Particles */}
      <svg width={pathWidth} height={28} viewBox={`0 0 ${pathWidth} 28`}>
        {/* Subtle base track */}
        <line
          x1={4}
          y1={14}
          x2={pathWidth - 10}
          y2={14}
          stroke="rgba(148, 163, 184, 0.18)"
          strokeWidth={3}
          strokeLinecap="round"
        />

        {/* Progressive thick line */}
        <line
          x1={4}
          y1={14}
          x2={pathWidth - 10}
          y2={14}
          stroke={trackColor}
          strokeWidth={3}
          strokeLinecap="round"
          strokeDasharray={pathWidth}
          strokeDashoffset={strokeDashoffset}
        />

        {/* 3 Gliding Particles */}
        {particles.map((p, idx) => (
          <circle
            key={idx}
            cx={p.cx}
            cy={14}
            r={idx === 1 ? 5 : 4.2}
            fill={p.color}
            opacity={p.alpha}
          />
        ))}

        {/* Arrowhead */}
        <polyline
          points={`${pathWidth - 18},7 ${pathWidth - 7},14 ${pathWidth - 18},21`}
          fill="none"
          stroke={trackColor}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={drawProgress}
        />
      </svg>
    </div>
  );
};

// ─── Act 2: Visual 3-Node Pipeline + Clean Icon Strip ────────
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

  const titleSpring = snappySpring(localFrame, ACT2_TITLE_START, fps, 180, 20);

  // Sequential Node springs (damping: 20, stiffness: 180)
  const node1Spring = snappySpring(localFrame, NODE1_START, fps, 180, 20);
  const node2Spring = snappySpring(localFrame, NODE2_START, fps, 180, 20);
  const node3Spring = snappySpring(localFrame, NODE3_START, fps, 180, 20);

  const benefitPillars = [
    {
      icon: <LockIcon />,
      title: "100% On-Device",
      subtitle: "Zero audio uploaded",
    },
    {
      icon: <ChipIcon />,
      title: "No Cloud GPU",
      subtitle: "Affordable for RT/RW",
    },
    {
      icon: <CommunityIcon />,
      title: "Modern Siskamling",
      subtitle: "Verified mutual aid",
    },
  ];

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        padding: "0 88px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 48,
        opacity: act2Opacity,
        transform: `scale(${driftScale})`,
        transformOrigin: "center center",
        willChange: "transform, opacity",
      }}
    >
      {/* Top Centered Title */}
      <h2
        style={{
          margin: 0,
          fontFamily: FONT_SANS,
          fontSize: 44,
          fontWeight: 700,
          color: TEXT_PRIMARY,
          letterSpacing: "-0.025em",
          textAlign: "center",
          opacity: interpolate(titleSpring, [0, 1], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          transform: `translateY(${interpolate(titleSpring, [0, 1], [16, 0])}px) scale(${interpolate(titleSpring, [0, 1], [0.98, 1.0])})`,
          willChange: "transform, opacity",
        }}
      >
        How AuraSafe Bridges Citizens &amp; Linmas
      </h2>

      {/* Center 3-Node Visual Pipeline (~1560px wide) */}
      <div
        style={{
          width: 1560,
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
        }}
      >
        {/* NODE 1: Night Commuter */}
        <div
          style={{
            width: 230,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            opacity: interpolate(node1Spring, [0, 1], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            transform: `translateY(${interpolate(node1Spring, [0, 1], [18, 0])}px) scale(${interpolate(node1Spring, [0, 1], [0.92, 1.0])})`,
            willChange: "transform, opacity",
          }}
        >
          <div
            style={{
              width: 140,
              height: 140,
              borderRadius: 34,
              backgroundColor: CARD_BG,
              border: `2px solid ${BLUE}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 16px 40px rgba(0, 0, 0, 0.45)",
            }}
          >
            <PhoneWaveIcon localFrame={localFrame} />
          </div>

          <div
            style={{
              marginTop: 20,
              fontFamily: FONT_SANS,
              fontSize: 24,
              fontWeight: 700,
              color: TEXT_PRIMARY,
              letterSpacing: "-0.015em",
            }}
          >
            Night Commuter
          </div>
          <div
            style={{
              marginTop: 6,
              fontFamily: FONT_SANS,
              fontSize: 17,
              fontWeight: 400,
              color: TEXT_MUTED,
            }}
          >
            Passive Audio AI
          </div>
        </div>

        {/* PATH 1: Encrypted GPS */}
        <AnimatedSignalPath
          localFrame={localFrame}
          startFrame={PATH1_START}
          label="Encrypted GPS"
          labelColor={BLUE_LIGHT}
          trackColor={BLUE}
          particleColors={[BLUE, RED, CYAN]}
        />

        {/* NODE 2: Linmas Guard */}
        <div
          style={{
            width: 230,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            opacity: interpolate(node2Spring, [0, 1], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            transform: `translateY(${interpolate(node2Spring, [0, 1], [18, 0])}px) scale(${interpolate(node2Spring, [0, 1], [0.92, 1.0])})`,
            willChange: "transform, opacity",
          }}
        >
          <div
            style={{
              width: 140,
              height: 140,
              borderRadius: 34,
              backgroundColor: CARD_BG,
              border: `2px solid ${RED}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 16px 40px rgba(0, 0, 0, 0.45)",
            }}
          >
            <LinmasMonitorIcon localFrame={localFrame} />
          </div>

          <div
            style={{
              marginTop: 20,
              fontFamily: FONT_SANS,
              fontSize: 24,
              fontWeight: 700,
              color: TEXT_PRIMARY,
              letterSpacing: "-0.015em",
            }}
          >
            Linmas Guard
          </div>
          <div
            style={{
              marginTop: 6,
              fontFamily: FONT_SANS,
              fontSize: 17,
              fontWeight: 400,
              color: TEXT_MUTED,
            }}
          >
            Real-Time Verify
          </div>
        </div>

        {/* PATH 2: 500m Radius */}
        <AnimatedSignalPath
          localFrame={localFrame}
          startFrame={PATH2_START}
          label="500m Radius"
          labelColor={EMERALD_LIGHT}
          trackColor={EMERALD}
          particleColors={[EMERALD, EMERALD_LIGHT, EMERALD]}
        />

        {/* NODE 3: Nearby Citizens */}
        <div
          style={{
            width: 230,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            opacity: interpolate(node3Spring, [0, 1], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            transform: `translateY(${interpolate(node3Spring, [0, 1], [18, 0])}px) scale(${interpolate(node3Spring, [0, 1], [0.92, 1.0])})`,
            willChange: "transform, opacity",
          }}
        >
          <div
            style={{
              width: 140,
              height: 140,
              borderRadius: 34,
              backgroundColor: CARD_BG,
              border: `2px solid ${EMERALD}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 16px 40px rgba(0, 0, 0, 0.45)",
            }}
          >
            <CommunityRadarIcon localFrame={localFrame} />
          </div>

          <div
            style={{
              marginTop: 20,
              fontFamily: FONT_SANS,
              fontSize: 24,
              fontWeight: 700,
              color: TEXT_PRIMARY,
              letterSpacing: "-0.015em",
            }}
          >
            Nearby Citizens
          </div>
          <div
            style={{
              marginTop: 6,
              fontFamily: FONT_SANS,
              fontSize: 17,
              fontWeight: 400,
              color: TEXT_MUTED,
            }}
          >
            Safe First Aid
          </div>
        </div>
      </div>

      {/* Bottom Clean Icon Strip — NO boxes, NO card borders */}
      <div
        style={{
          width: 1480,
          paddingTop: 32,
          borderTop: "1px solid rgba(148, 163, 184, 0.14)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        {benefitPillars.map((pillar, idx) => {
          const pillarSpring = snappySpring(
            localFrame,
            PILLARS_START + idx * PILLAR_STAGGER,
            fps,
            180,
            20
          );

          return (
            <div
              key={pillar.title}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 18,
                opacity: interpolate(pillarSpring, [0, 1], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }),
                transform: `translateY(${interpolate(pillarSpring, [0, 1], [16, 0])}px)`,
                willChange: "transform, opacity",
              }}
            >
              {pillar.icon}

              <div>
                <div
                  style={{
                    fontFamily: FONT_SANS,
                    fontSize: 23,
                    fontWeight: 700,
                    color: TEXT_PRIMARY,
                    letterSpacing: "-0.015em",
                    lineHeight: 1.2,
                  }}
                >
                  {pillar.title}
                </div>
                <div
                  style={{
                    marginTop: 4,
                    fontFamily: FONT_SANS,
                    fontSize: 17,
                    fontWeight: 400,
                    color: TEXT_MUTED,
                  }}
                >
                  {pillar.subtitle}
                </div>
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
