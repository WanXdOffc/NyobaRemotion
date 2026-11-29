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
import { SUBTITLES_SCENE5, UNIVERSITY, YAMNET_METRICS } from "../config/data";
import { BrandHeader, GdgBracketLogo } from "../components/BrandHeader";
import { SubtitleOverlay } from "../components/SubtitleOverlay";

// ─── Midnight-Navy Palette ───────────────────────────────────
const BG = "#0B1120";
const CARD_BG = "#111B2E";
const CARD_BORDER = "rgba(148, 163, 184, 0.16)";
const DIVIDER = "#1E293B";

const TEXT_PRIMARY = "#F8FAFC";
const TEXT_SECONDARY = "#CBD5E1";
const TEXT_MUTED = "#94A3B8";
const TEXT_DIM = "#64748B";

const BLUE = "#3B82F6";
const BLUE_LIGHT = "#60A5FA";
const EMERALD = "#10B981";

const FONT_SANS = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";
const FONT_MONO =
  "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

// ─── Scene Timing ────────────────────────────────────────────
// SCENE_FRAMES.scene5 = 853 frames (28.43s @ 30fps)
const SCENE5_TOTAL_FRAMES = SCENE_FRAMES.scene5;
const NEXT_STEPS_FOCUS_FRAME = 515;
const OUTRO_START_FRAME = 815;

const FADE_IN_FRAMES = 6;
const PART1_FADE_OUT_FRAMES = 6;
const OUTRO_FADE_IN_FRAMES = 6;
const FINAL_FADE_OUT_FRAMES = 18;
const SAFE_BOTTOM_PX = 160;

const COMPLETED_LIST = [
  {
    title: "Supabase PostGIS & 500m RPC",
    description:
      "user_locations, incidents, GIST indexes & get_nearby_citizens verified (70.72m test).",
  },
  {
    title: "Fine-Tuned YAMNet (.tflite)",
    description:
      "Exported into 2 on-device TFLite models (feature extractor + classifier).",
  },
  {
    title: "Figma Core UI & Flutter Setup",
    description:
      "Initial citizen & Linmas flows designed; Flutter project initialized.",
  },
];

const REMAINING_TASKS = [
  {
    num: "01",
    title: "TFLite + Flutter Integration",
    description:
      "Run on-device scream & crash inference inside active Night Walk mode.",
  },
  {
    num: "02",
    title: "End-to-End Realtime Routing",
    description:
      "Connect mobile trigger, Linmas verification, and 500m citizen alerts.",
  },
  {
    num: "03",
    title: "Acoustic & Field Validation",
    description:
      "Threshold tuning across distances and ambient street noise.",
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

/** Minimalist SVG checkmark */
const CheckIcon: React.FC = () => (
  <svg
    width={20}
    height={20}
    viewBox="0 0 20 20"
    fill="none"
    style={{ flexShrink: 0, marginTop: 2 }}
  >
    <circle cx={10} cy={10} r={9} stroke={EMERALD} strokeWidth={1.5} />
    <path
      d="M6.2 10.3 L8.8 12.9 L14.0 7.5"
      stroke={EMERALD}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

// ─── Part 1: Honest Progress vs. Next Steps ──────────────────
const Part1ProgressRoadmap: React.FC<{ frame: number; fps: number }> = ({
  frame,
  fps,
}) => {
  const part1Opacity = interpolate(
    frame,
    [OUTRO_START_FRAME - PART1_FADE_OUT_FRAMES, OUTRO_START_FRAME],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Continuous camera drift across Part 1 (outside BrandHeader & SubtitleOverlay)
  const driftScale = interpolate(
    frame,
    [0, OUTRO_START_FRAME],
    [1.0, 1.022],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const headerSpring = snappySpring(frame, 3, fps);

  // Right column dims at 0.35 early on, then smoothly illuminates to 1.0 when narrator starts Next Steps
  const rightColumnOpacity = interpolate(
    frame,
    [NEXT_STEPS_FOCUS_FRAME - 8, NEXT_STEPS_FOCUS_FRAME + 6],
    [0.35, 1.0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const keyMetrics = YAMNET_METRICS.slice(0, 3);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        opacity: part1Opacity,
      }}
    >
      {/* Top Bar stays rock solid */}
      <BrandHeader signalColor={EMERALD} />

      {/* Main Content Container with Subtle Camera Drift */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          transform: `scale(${driftScale})`,
          transformOrigin: "center center",
          willChange: "transform",
        }}
      >
        {/* Section Title */}
        <div
          style={{
            padding: "24px 88px 0 88px",
            opacity: interpolate(headerSpring, [0, 1], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            transform: `translateY(${interpolate(headerSpring, [0, 1], [18, 0])}px) scale(${interpolate(headerSpring, [0, 1], [0.98, 1.0])})`,
            willChange: "transform, opacity",
          }}
        >
          <div
            style={{
              fontFamily: FONT_MONO,
              fontSize: 13.5,
              fontWeight: 600,
              color: TEXT_MUTED,
              letterSpacing: "0.1em",
            }}
          >
            05&nbsp;&nbsp;/&nbsp;&nbsp;CURRENT STATUS &amp; ROADMAP
          </div>
          <h2
            style={{
              margin: "8px 0 0 0",
              fontFamily: FONT_SANS,
              fontSize: 40,
              fontWeight: 700,
              color: TEXT_PRIMARY,
              letterSpacing: "-0.025em",
              lineHeight: 1.18,
            }}
          >
            What&apos;s Built Today — and What&apos;s Next for Final Day
          </h2>
        </div>

        {/* 2-Column Split Grid */}
        <div
          style={{
            flex: 1,
            padding: "24px 88px 0 88px",
            display: "grid",
            gridTemplateColumns: "1.1fr 0.9fr",
            gap: 36,
            alignItems: "stretch",
          }}
        >
          {/* ══ LEFT COLUMN: COMPLETED ══ */}
          <div
            style={{
              position: "relative",
              overflow: "hidden",
              backgroundColor: CARD_BG,
              border: `1px solid ${CARD_BORDER}`,
              borderRadius: 12,
              padding: 28,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            {/* Top Emerald Accent Bar (3px) */}
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                height: 3,
                backgroundColor: EMERALD,
              }}
            />

            <div>
              {/* Column Header */}
              <div
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: 13.5,
                  fontWeight: 700,
                  color: EMERALD,
                  letterSpacing: "0.08em",
                }}
              >
                ✓ COMPLETED &amp; TESTED
              </div>

              {/* 3 Completed Items (staggered 6 frames) */}
              <div
                style={{
                  marginTop: 20,
                  display: "flex",
                  flexDirection: "column",
                  gap: 16,
                }}
              >
                {COMPLETED_LIST.map((item, idx) => {
                  const itemSpring = snappySpring(frame, 8 + idx * 6, fps);
                  return (
                    <div
                      key={item.title}
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 14,
                        opacity: interpolate(itemSpring, [0, 1], [0, 1], {
                          extrapolateLeft: "clamp",
                          extrapolateRight: "clamp",
                        }),
                        transform: `translateY(${interpolate(itemSpring, [0, 1], [18, 0])}px) scale(${interpolate(itemSpring, [0, 1], [0.98, 1.0])})`,
                        willChange: "transform, opacity",
                      }}
                    >
                      <CheckIcon />
                      <div>
                        <div
                          style={{
                            fontFamily: FONT_SANS,
                            fontSize: 19,
                            fontWeight: 600,
                            color: TEXT_PRIMARY,
                            lineHeight: 1.3,
                          }}
                        >
                          {item.title}
                        </div>
                        <div
                          style={{
                            marginTop: 4,
                            fontFamily: FONT_SANS,
                            fontSize: 14.5,
                            color: TEXT_MUTED,
                            lineHeight: 1.4,
                          }}
                        >
                          {item.description}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom Evaluation Proof */}
            <div
              style={{
                marginTop: 20,
                paddingTop: 20,
                borderTop: `1px solid ${DIVIDER}`,
                display: "grid",
                gridTemplateColumns: "1.45fr 0.85fr",
                gap: 20,
                alignItems: "center",
              }}
            >
              {/* Left: YAMNet Classification Report Image */}
              <div
                style={{
                  backgroundColor: "#1E1E1E",
                  border: `1px solid ${CARD_BORDER}`,
                  borderRadius: 8,
                  overflow: "hidden",
                  height: 204,
                  position: "relative",
                }}
              >
                <Img
                  src={staticFile("demo/yamnet_report.png")}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    objectPosition: "left bottom",
                    display: "block",
                  }}
                />
              </div>

              {/* Right: 3 Key Metrics */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                }}
              >
                <div
                  style={{
                    fontFamily: FONT_MONO,
                    fontSize: 11.5,
                    fontWeight: 600,
                    color: TEXT_DIM,
                    letterSpacing: "0.08em",
                  }}
                >
                  EARLY TEST • 1,701 SAMPLES
                </div>

                {keyMetrics.map((metric) => (
                  <div
                    key={metric.label}
                    style={{
                      display: "flex",
                      alignItems: "baseline",
                      justifyContent: "space-between",
                      borderBottom: `1px solid ${DIVIDER}`,
                      paddingBottom: 6,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: FONT_SANS,
                        fontSize: 14,
                        color: TEXT_SECONDARY,
                      }}
                    >
                      {metric.label}
                    </span>
                    <span
                      style={{
                        fontFamily: FONT_SANS,
                        fontSize: 22,
                        fontWeight: 700,
                        color: EMERALD,
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {metric.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ══ RIGHT COLUMN: NEXT STEPS TO FINAL DAY ══ */}
          <div
            style={{
              position: "relative",
              overflow: "hidden",
              backgroundColor: CARD_BG,
              border: `1px solid ${CARD_BORDER}`,
              borderRadius: 12,
              padding: 28,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              opacity: rightColumnOpacity,
            }}
          >
            {/* Top Electric Blue Accent Bar (3px) */}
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

            <div>
              {/* Column Header */}
              <div
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: 13.5,
                  fontWeight: 700,
                  color: BLUE_LIGHT,
                  letterSpacing: "0.08em",
                }}
              >
                → REMAINING TASKS
              </div>

              {/* 3 Numbered Roadmap Items */}
              <div
                style={{
                  marginTop: 20,
                  display: "flex",
                  flexDirection: "column",
                  gap: 18,
                }}
              >
                {REMAINING_TASKS.map((task, idx) => {
                  const taskSpring = snappySpring(
                    frame,
                    NEXT_STEPS_FOCUS_FRAME + idx * 5,
                    fps
                  );
                  const translateY =
                    frame >= NEXT_STEPS_FOCUS_FRAME - 8
                      ? interpolate(taskSpring, [0, 1], [14, 0])
                      : 0;
                  const scale =
                    frame >= NEXT_STEPS_FOCUS_FRAME - 8
                      ? interpolate(taskSpring, [0, 1], [0.98, 1.0])
                      : 1.0;

                  return (
                    <div
                      key={task.num}
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 14,
                        transform: `translateY(${translateY}px) scale(${scale})`,
                        willChange: "transform",
                      }}
                    >
                      <span
                        style={{
                          fontFamily: FONT_MONO,
                          fontSize: 14,
                          fontWeight: 600,
                          color: BLUE_LIGHT,
                          width: 28,
                          flexShrink: 0,
                          marginTop: 3,
                        }}
                      >
                        {task.num}
                      </span>

                      <div>
                        <div
                          style={{
                            fontFamily: FONT_SANS,
                            fontSize: 19,
                            fontWeight: 600,
                            color: TEXT_PRIMARY,
                            lineHeight: 1.3,
                          }}
                        >
                          {task.title}
                        </div>
                        <div
                          style={{
                            marginTop: 4,
                            fontFamily: FONT_SANS,
                            fontSize: 14.5,
                            color: TEXT_MUTED,
                            lineHeight: 1.45,
                          }}
                        >
                          {task.description}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom: 2 Target Benchmark Metric Boxes */}
            <div
              style={{
                marginTop: 20,
                paddingTop: 20,
                borderTop: `1px solid ${DIVIDER}`,
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 16,
              }}
            >
              {/* Box 1: Target Latency */}
              <div
                style={{
                  backgroundColor: BG,
                  border: `1px solid ${CARD_BORDER}`,
                  borderTop: `2px solid ${BLUE}`,
                  borderRadius: 8,
                  padding: "16px 20px",
                }}
              >
                <div
                  style={{
                    fontFamily: FONT_MONO,
                    fontSize: 12,
                    fontWeight: 600,
                    color: BLUE_LIGHT,
                    letterSpacing: "0.08em",
                  }}
                >
                  TARGET LATENCY
                </div>
                <div
                  style={{
                    marginTop: 8,
                    fontFamily: FONT_SANS,
                    fontSize: 40,
                    fontWeight: 800,
                    color: TEXT_PRIMARY,
                    fontVariantNumeric: "tabular-nums",
                    lineHeight: 1.05,
                  }}
                >
                  &lt; 15s
                </div>
                <div
                  style={{
                    marginTop: 6,
                    fontFamily: FONT_SANS,
                    fontSize: 13.5,
                    color: TEXT_MUTED,
                  }}
                >
                  incl. 10s cancel window
                </div>
              </div>

              {/* Box 2: Target Recall */}
              <div
                style={{
                  backgroundColor: BG,
                  border: `1px solid ${CARD_BORDER}`,
                  borderTop: `2px solid ${EMERALD}`,
                  borderRadius: 8,
                  padding: "16px 20px",
                }}
              >
                <div
                  style={{
                    fontFamily: FONT_MONO,
                    fontSize: 12,
                    fontWeight: 600,
                    color: EMERALD,
                    letterSpacing: "0.08em",
                  }}
                >
                  TARGET RECALL
                </div>
                <div
                  style={{
                    marginTop: 8,
                    fontFamily: FONT_SANS,
                    fontSize: 40,
                    fontWeight: 800,
                    color: TEXT_PRIMARY,
                    fontVariantNumeric: "tabular-nums",
                    lineHeight: 1.05,
                  }}
                >
                  ≥ 85%
                </div>
                <div
                  style={{
                    marginTop: 6,
                    fontFamily: FONT_SANS,
                    fontSize: 13.5,
                    color: TEXT_MUTED,
                  }}
                >
                  scream &amp; crash trials
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── Part 2: Clean Closing Screen ────────────────────────────
const Part2Outro: React.FC<{ frame: number; fps: number }> = ({
  frame,
  fps,
}) => {
  const localFrame = Math.max(0, frame - OUTRO_START_FRAME);
  const outroOpacity = interpolate(
    frame,
    [OUTRO_START_FRAME, OUTRO_START_FRAME + OUTRO_FADE_IN_FRAMES],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Subtle camera drift on Outro
  const driftScale = interpolate(
    frame,
    [OUTRO_START_FRAME, SCENE5_TOTAL_FRAMES],
    [1.0, 1.022],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const outroSpring = snappySpring(localFrame, 0, fps);
  const translateY = interpolate(outroSpring, [0, 1], [18, 0]);
  const pushScale = interpolate(outroSpring, [0, 1], [0.98, 1.0]);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        opacity: outroOpacity,
        transform: `translateY(${translateY}px) scale(${pushScale * driftScale})`,
        willChange: "transform, opacity",
      }}
    >
      {/* GDG Bracket Logo + STACK 2026 • GDGoC ITB */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          marginBottom: 22,
        }}
      >
        <GdgBracketLogo />
        <span
          style={{
            fontFamily: FONT_MONO,
            fontSize: 16,
            fontWeight: 500,
            color: TEXT_MUTED,
            letterSpacing: "0.08em",
          }}
        >
          STACK 2026&nbsp;&nbsp;•&nbsp;&nbsp;GDGoC ITB
        </span>
      </div>

      {/* Main Title */}
      <h1
        style={{
          margin: 0,
          fontFamily: FONT_SANS,
          fontSize: 88,
          fontWeight: 800,
          color: TEXT_PRIMARY,
          letterSpacing: "-0.03em",
          lineHeight: 1.05,
        }}
      >
        AuraSafe
      </h1>

      {/* Tagline */}
      <p
        style={{
          margin: "16px 0 0 0",
          fontFamily: FONT_SANS,
          fontSize: 24,
          fontWeight: 400,
          color: TEXT_SECONDARY,
          letterSpacing: "-0.01em",
        }}
      >
        AI-Powered Acoustic Emergency Network
      </p>

      {/* Thin short horizontal rule */}
      <div
        style={{
          width: 64,
          height: 1,
          backgroundColor: "#334155",
          margin: "28px 0 22px 0",
        }}
      />

      {/* Team & University */}
      <span
        style={{
          fontFamily: FONT_SANS,
          fontSize: 18,
          fontWeight: 500,
          color: TEXT_MUTED,
        }}
      >
        Team Brimstone&nbsp;&nbsp;—&nbsp;&nbsp;{UNIVERSITY}
      </span>
    </div>
  );
};

// ─── Scene5Progress ──────────────────────────────────────────
export const Scene5Progress: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  const sceneOpacity = interpolate(frame, [0, FADE_IN_FRAMES], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Final 18 frames smooth fade-out to #0B1120 matching BGM fade-out in MainVideo
  const finalFadeOutOpacity = interpolate(
    frame,
    [SCENE5_TOTAL_FRAMES - FINAL_FADE_OUT_FRAMES, SCENE5_TOTAL_FRAMES - 1],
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
      <Audio src={staticFile("audio/05_progress_next.mp3")} volume={1.0} />

      {/* SFX: Whoosh at Scene start & Outro transition */}
      <Sequence durationInFrames={32}>
        <Audio src={staticFile("SFX/woosh.mp3")} trimBefore={3} volume={0.22} />
      </Sequence>
      <Sequence from={OUTRO_START_FRAME} durationInFrames={32}>
        <Audio src={staticFile("SFX/woosh.mp3")} trimBefore={3} volume={0.22} />
      </Sequence>

      {/* SFX: Verified chime right as Scene 5 opens on Completed & Tested */}
      <Sequence from={4} durationInFrames={25}>
        <Audio src={staticFile("SFX/verified.mp3")} volume={0.24} />
      </Sequence>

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

      {/* Static grid */}
      <StaticGrid width={width} height={height} />

      {/* Safe workspace above bottom: 160px */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: SAFE_BOTTOM_PX,
        }}
      >
        {frame <= OUTRO_START_FRAME + 2 && (
          <Part1ProgressRoadmap frame={frame} fps={fps} />
        )}

        {frame >= OUTRO_START_FRAME - 2 && (
          <Part2Outro frame={frame} fps={fps} />
        )}
      </div>

      {/* Subtitles (rock solid) */}
      <SubtitleOverlay subtitles={SUBTITLES_SCENE5} fps={fps} />

      {/* Final 18-frame #0B1120 fade-out overlay */}
      {finalFadeOutOpacity > 0 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: BG,
            opacity: finalFadeOutOpacity,
            zIndex: 200,
            pointerEvents: "none",
          }}
        />
      )}
    </div>
  );
};
