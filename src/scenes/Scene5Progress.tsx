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
import { SUBTITLES_SCENE5, UNIVERSITY } from "../config/data";
import { BrandHeader, GdgBracketLogo } from "../components/BrandHeader";
import { SubtitleOverlay } from "../components/SubtitleOverlay";

// ─── Midnight-Navy Palette ───────────────────────────────────
const BG = "#0B1120";
const CARD_BG = "#111B2E";
const CARD_BORDER = "rgba(148, 163, 184, 0.16)";
const TRACK_BG = "#1E293B";

const TEXT_PRIMARY = "#F8FAFC";
const TEXT_SECONDARY = "#CBD5E1";
const TEXT_MUTED = "#94A3B8";

const BLUE = "#3B82F6";
const CYAN = "#38BDF8";
const EMERALD = "#10B981";

const FONT_SANS = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";
const FONT_MONO =
  "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

// ─── Scene Timing (Synced to 05_progress_next.mp3: 28.16s) ────
// SCENE_FRAMES.scene5 = 853 frames
//   Babak 1 (0..515):    Built & Tested Today (audio 0.03s–17.12s)
//   Babak 2 (515..815):  Roadmap to Final Day (audio 17.65s–27.02s)
//   Babak 3 (815..853):  Outro "Thank you."   (audio 27.53s–27.93s)
const SCENE5_TOTAL_FRAMES = SCENE_FRAMES.scene5;
const ACT2_START_FRAME = 515;
const OUTRO_START_FRAME = 815;

const SLIDE_TRANSITION = 10;
const FADE_IN_FRAMES = 6;
const FINAL_FADE_OUT_FRAMES = 18;
const SAFE_BOTTOM_PX = 160;

const BUILT_ACHIEVEMENTS = [
  {
    title: "PostGIS 500m Spatial RPC",
    subtitle: "Tested • 70.72m query",
  },
  {
    title: "2 Fine-Tuned YAMNet Models",
    subtitle: "Exported to .tflite",
  },
  {
    title: "Core Figma UI & Flutter Base",
    subtitle: "Citizen & Linmas flows",
  },
];

const YAMNET_GAUGES = [
  { label: "Overall Accuracy", pct: 81 },
  { label: "Crash Recall", pct: 93 },
  { label: "Scream Recall", pct: 80 },
];

const ROADMAP_TIMELINE = [
  {
    num: "1",
    title: "Flutter + TFLite",
    subtitle: "On-device inference",
    triggerFrame: 10,
  },
  {
    num: "2",
    title: "End-to-End Realtime",
    subtitle: "Live alert & 500m route",
    triggerFrame: 34,
  },
  {
    num: "3",
    title: "Field Validation",
    subtitle: "Noise & distance tuning",
    triggerFrame: 58,
  },
];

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

/** Self-drawing SVG checkmark inside an emerald circle */
const DrawingCheckCircle: React.FC<{
  frame: number;
  startFrame: number;
}> = ({ frame, startFrame }) => {
  const pathLength = 26;
  const drawProgress = interpolate(
    frame,
    [startFrame, startFrame + 12],
    [pathLength, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const circleOpacity = interpolate(
    frame,
    [startFrame - 2, startFrame + 4],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  return (
    <div
      style={{
        width: 44,
        height: 44,
        borderRadius: "50%",
        backgroundColor: "rgba(16, 185, 129, 0.14)",
        border: `2px solid ${EMERALD}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        opacity: circleOpacity,
      }}
    >
      <svg width={24} height={24} viewBox="0 0 24 24" fill="none">
        <path
          d="M5.5 12.5 L10 17 L18.5 7.5"
          stroke={EMERALD}
          strokeWidth={2.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={pathLength}
          strokeDashoffset={drawProgress}
        />
      </svg>
    </div>
  );
};

// ─── BABAK 1: Built & Tested Today (Full Screen) ─────────────
const Babak1BuiltToday: React.FC<{ frame: number; fps: number }> = ({
  frame,
  fps,
}) => {
  // Slide left + fade out smoothly into Babak 2 over 10 frames
  const exitProgress = interpolate(
    frame,
    [ACT2_START_FRAME - SLIDE_TRANSITION, ACT2_START_FRAME],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const actOpacity = 1 - exitProgress;
  const actSlideX = interpolate(exitProgress, [0, 1], [0, -90]);

  // Continuous camera drift
  const driftScale = interpolate(
    frame,
    [0, ACT2_START_FRAME],
    [1.0, 1.022],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const titleSpring = snappySpring(frame, 3, fps);
  const reportSpring = snappySpring(frame, 14, fps);

  // Slow zoom-in on yamnet_report.png so report figures stay legible
  const reportZoom = interpolate(
    frame,
    [0, ACT2_START_FRAME],
    [1.0, 1.07],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        padding: "20px 88px 0 88px",
        display: "flex",
        flexDirection: "column",
        opacity: actOpacity,
        transform: `translateX(${actSlideX}px) scale(${driftScale})`,
        transformOrigin: "center center",
        willChange: "transform, opacity",
      }}
    >
      {/* Top Title with Emerald Indicator Dot (NO monospace AI slop) */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          opacity: interpolate(titleSpring, [0, 1], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          transform: `translateY(${interpolate(titleSpring, [0, 1], [16, 0])}px)`,
          willChange: "transform, opacity",
        }}
      >
        <div
          style={{
            width: 12,
            height: 12,
            borderRadius: "50%",
            backgroundColor: EMERALD,
            flexShrink: 0,
          }}
        />
        <h2
          style={{
            margin: 0,
            fontFamily: FONT_SANS,
            fontSize: 42,
            fontWeight: 800,
            color: TEXT_PRIMARY,
            letterSpacing: "-0.025em",
          }}
        >
          Built &amp; Tested Today
        </h2>
      </div>

      {/* Full-Screen 2-Side Split */}
      <div
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          gap: 56,
        }}
      >
        {/* Left (~46%): 3 Big Achievements with Self-Drawing Checkmarks */}
        <div
          style={{
            flex: 46,
            display: "flex",
            flexDirection: "column",
            gap: 34,
          }}
        >
          {BUILT_ACHIEVEMENTS.map((item, idx) => {
            const delay = 10 + idx * 28;
            const itemSpring = snappySpring(frame, delay, fps, 180, 22);
            return (
              <div
                key={item.title}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 20,
                  opacity: interpolate(itemSpring, [0, 1], [0, 1], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  }),
                  transform: `translateY(${interpolate(itemSpring, [0, 1], [18, 0])}px) scale(${interpolate(itemSpring, [0, 1], [0.98, 1.0])})`,
                  willChange: "transform, opacity",
                }}
              >
                <DrawingCheckCircle frame={frame} startFrame={delay} />

                <div>
                  <div
                    style={{
                      fontFamily: FONT_SANS,
                      fontSize: 27,
                      fontWeight: 700,
                      color: TEXT_PRIMARY,
                      letterSpacing: "-0.015em",
                      lineHeight: 1.2,
                    }}
                  >
                    {item.title}
                  </div>
                  <div
                    style={{
                      marginTop: 6,
                      fontFamily: FONT_SANS,
                      fontSize: 19,
                      fontWeight: 400,
                      color: TEXT_MUTED,
                    }}
                  >
                    {item.subtitle}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right (~54%): LARGE yamnet_report.png + 3 Animated Metric Gauges */}
        <div
          style={{
            flex: 54,
            display: "flex",
            flexDirection: "column",
            gap: 20,
            opacity: interpolate(reportSpring, [0, 1], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            transform: `translateY(${interpolate(reportSpring, [0, 1], [18, 0])}px) scale(${interpolate(reportSpring, [0, 1], [0.98, 1.0])})`,
            willChange: "transform, opacity",
          }}
        >
          {/* Large Classification Report Image (~860px wide, zoomed on report bottom) */}
          <div
            style={{
              width: "100%",
              height: 410,
              backgroundColor: "#1E1E1E",
              border: `1.5px solid rgba(16, 185, 129, 0.35)`,
              borderRadius: 12,
              overflow: "hidden",
              boxShadow: "0 20px 50px rgba(0, 0, 0, 0.45)",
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
                transform: `scale(${reportZoom})`,
                transformOrigin: "left bottom",
                display: "block",
                willChange: "transform",
              }}
            />
          </div>

          {/* 3 Animated Metric Gauges / Progress Bars */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 18,
            }}
          >
            {YAMNET_GAUGES.map((gauge, idx) => {
              const gaugeDelay = 34 + idx * 8;
              const rawProgress = snappySpring(frame, gaugeDelay, fps, 160, 22);
              const progress = Math.max(0, Math.min(1, rawProgress));
              const displayValue = Math.round(gauge.pct * progress);
              const scaleX = (gauge.pct / 100) * progress;

              return (
                <div
                  key={gauge.label}
                  style={{
                    backgroundColor: CARD_BG,
                    border: `1px solid ${CARD_BORDER}`,
                    borderRadius: 10,
                    padding: "16px 20px",
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                  }}
                >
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
                        fontSize: 44,
                        fontWeight: 800,
                        color: EMERALD,
                        fontVariantNumeric: "tabular-nums",
                        lineHeight: 1.0,
                      }}
                    >
                      {displayValue}%
                    </span>
                  </div>

                  <div
                    style={{
                      fontFamily: FONT_SANS,
                      fontSize: 15.5,
                      fontWeight: 500,
                      color: TEXT_SECONDARY,
                    }}
                  >
                    {gauge.label}
                  </div>

                  {/* Animated Bar */}
                  <div
                    style={{
                      width: "100%",
                      height: 8,
                      backgroundColor: TRACK_BG,
                      borderRadius: 4,
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: "100%",
                        height: "100%",
                        backgroundColor: EMERALD,
                        borderRadius: 4,
                        transform: `scaleX(${scaleX})`,
                        transformOrigin: "left center",
                        willChange: "transform",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── BABAK 2: Next Steps to Final Day (Horizontal Timeline + Giant Targets) ──
const Babak2Roadmap: React.FC<{ frame: number; fps: number }> = ({
  frame,
  fps,
}) => {
  const localFrame = Math.max(0, frame - ACT2_START_FRAME);

  // Horizontal slide-in from right (10 frames) + slide-out left into Outro (10 frames)
  const enterProgress = interpolate(
    frame,
    [ACT2_START_FRAME - 4, ACT2_START_FRAME + 6],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const exitProgress = interpolate(
    frame,
    [OUTRO_START_FRAME - SLIDE_TRANSITION, OUTRO_START_FRAME],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const actOpacity = Math.min(enterProgress, 1 - exitProgress);
  const actSlideX =
    interpolate(enterProgress, [0, 1], [110, 0]) +
    interpolate(exitProgress, [0, 1], [0, -70]);

  const driftScale = interpolate(
    frame,
    [ACT2_START_FRAME, OUTRO_START_FRAME],
    [1.0, 1.022],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Horizontal timeline progress line draws left -> right (localFrame 8..65)
  const lineProgress = interpolate(localFrame, [8, 65], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Giant target benchmarks pop-in (spring damping: 16, stiffness: 200)
  const target1Spring = spring({
    frame: localFrame - 72,
    fps,
    config: { damping: 16, stiffness: 200, mass: 0.9 },
  });
  const target2Spring = spring({
    frame: localFrame - 84,
    fps,
    config: { damping: 16, stiffness: 200, mass: 0.9 },
  });

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        padding: "20px 88px 0 88px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        opacity: actOpacity,
        transform: `translateX(${actSlideX}px) scale(${driftScale})`,
        transformOrigin: "center center",
        willChange: "transform, opacity",
      }}
    >
      {/* Top Title */}
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div
          style={{
            width: 12,
            height: 12,
            borderRadius: "50%",
            backgroundColor: BLUE,
            flexShrink: 0,
          }}
        />
        <h2
          style={{
            margin: 0,
            fontFamily: FONT_SANS,
            fontSize: 42,
            fontWeight: 800,
            color: TEXT_PRIMARY,
            letterSpacing: "-0.025em",
          }}
        >
          Roadmap to Final Day
        </h2>
      </div>

      {/* Center: Horizontal 3-Step Animated Timeline */}
      <div
        style={{
          width: 1520,
          alignSelf: "center",
          position: "relative",
          paddingTop: 10,
        }}
      >
        {/* Connecting Track & Blue Progress Line centered through the 84px circles */}
        <div
          style={{
            position: "absolute",
            top: 52, // 10px pad + 42px half circle
            left: "16.6%",
            right: "16.6%",
            height: 4,
            backgroundColor: TRACK_BG,
            borderRadius: 2,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: "100%",
              height: "100%",
              backgroundColor: BLUE,
              transform: `scaleX(${lineProgress})`,
              transformOrigin: "left center",
              willChange: "transform",
            }}
          />
        </div>

        {/* 3 Timeline Nodes */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            position: "relative",
            zIndex: 2,
          }}
        >
          {ROADMAP_TIMELINE.map((step) => {
            const nodeSpring = snappySpring(
              localFrame,
              step.triggerFrame,
              fps,
              190,
              18
            );
            const isLit = localFrame >= step.triggerFrame;
            const nodeLift = isLit
              ? interpolate(nodeSpring, [0, 1], [10, -4])
              : 6;
            const nodeScale = isLit
              ? interpolate(nodeSpring, [0, 1], [0.92, 1.0])
              : 0.94;

            return (
              <div
                key={step.num}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  textAlign: "center",
                  transform: `translateY(${nodeLift}px) scale(${nodeScale})`,
                  opacity: isLit ? 1 : 0.45,
                  willChange: "transform, opacity",
                }}
              >
                {/* Large Number Circle (84x84) */}
                <div
                  style={{
                    width: 84,
                    height: 84,
                    borderRadius: "50%",
                    backgroundColor: isLit ? "#1E3A8A" : CARD_BG,
                    border: `3px solid ${isLit ? BLUE : "#334155"}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: isLit
                      ? "0 14px 35px rgba(59, 130, 246, 0.25)"
                      : "none",
                  }}
                >
                  <span
                    style={{
                      fontFamily: FONT_MONO,
                      fontSize: 32,
                      fontWeight: 700,
                      color: isLit ? "#FFFFFF" : TEXT_MUTED,
                    }}
                  >
                    {step.num}
                  </span>
                </div>

                <div
                  style={{
                    marginTop: 22,
                    fontFamily: FONT_SANS,
                    fontSize: 28,
                    fontWeight: 700,
                    color: TEXT_PRIMARY,
                    letterSpacing: "-0.015em",
                  }}
                >
                  {step.title}
                </div>
                <div
                  style={{
                    marginTop: 6,
                    fontFamily: FONT_SANS,
                    fontSize: 18,
                    fontWeight: 400,
                    color: TEXT_MUTED,
                  }}
                >
                  {step.subtitle}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom: 2 Giant Target Benchmark Numbers Pop-In */}
      <div
        style={{
          width: 1120,
          alignSelf: "center",
          marginBottom: 24,
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 44,
        }}
      >
        {/* Left Target: < 15s */}
        <div
          style={{
            backgroundColor: CARD_BG,
            border: `1px solid ${CARD_BORDER}`,
            borderTop: `3px solid ${CYAN}`,
            borderRadius: 14,
            padding: "24px 32px",
            textAlign: "center",
            opacity: interpolate(target1Spring, [0, 1], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            transform: `scale(${interpolate(target1Spring, [0, 1], [0.88, 1.0])})`,
            willChange: "transform, opacity",
          }}
        >
          <div
            style={{
              fontFamily: FONT_SANS,
              fontSize: 72,
              fontWeight: 800,
              color: CYAN,
              fontVariantNumeric: "tabular-nums",
              lineHeight: 1.0,
              letterSpacing: "-0.03em",
            }}
          >
            &lt; 15s
          </div>
          <div
            style={{
              marginTop: 10,
              fontFamily: FONT_SANS,
              fontSize: 20,
              fontWeight: 500,
              color: TEXT_SECONDARY,
            }}
          >
            End-to-End Alert Latency
          </div>
        </div>

        {/* Right Target: >= 85% */}
        <div
          style={{
            backgroundColor: CARD_BG,
            border: `1px solid ${CARD_BORDER}`,
            borderTop: `3px solid ${EMERALD}`,
            borderRadius: 14,
            padding: "24px 32px",
            textAlign: "center",
            opacity: interpolate(target2Spring, [0, 1], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            transform: `scale(${interpolate(target2Spring, [0, 1], [0.88, 1.0])})`,
            willChange: "transform, opacity",
          }}
        >
          <div
            style={{
              fontFamily: FONT_SANS,
              fontSize: 72,
              fontWeight: 800,
              color: EMERALD,
              fontVariantNumeric: "tabular-nums",
              lineHeight: 1.0,
              letterSpacing: "-0.03em",
            }}
          >
            ≥ 85%
          </div>
          <div
            style={{
              marginTop: 10,
              fontFamily: FONT_SANS,
              fontSize: 20,
              fontWeight: 500,
              color: TEXT_SECONDARY,
            }}
          >
            Distress Detection Recall
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── BABAK 3: Clean Closing Screen (Outro) ───────────────────
const Babak3Outro: React.FC<{ frame: number; fps: number }> = ({
  frame,
  fps,
}) => {
  const localFrame = Math.max(0, frame - OUTRO_START_FRAME);
  const outroOpacity = interpolate(
    frame,
    [OUTRO_START_FRAME - 4, OUTRO_START_FRAME + 6],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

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

  const isOutro = frame >= OUTRO_START_FRAME;
  const headerDotColor = frame >= ACT2_START_FRAME ? BLUE : EMERALD;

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

      {/* SFX: Whoosh on Scene start, Babak 2 slide transition, & Outro */}
      <Sequence durationInFrames={32}>
        <Audio src={staticFile("SFX/woosh.mp3")} trimBefore={3} volume={0.22} />
      </Sequence>
      <Sequence from={ACT2_START_FRAME - 4} durationInFrames={32}>
        <Audio src={staticFile("SFX/woosh.mp3")} trimBefore={3} volume={0.22} />
      </Sequence>
      <Sequence from={OUTRO_START_FRAME - 4} durationInFrames={32}>
        <Audio src={staticFile("SFX/woosh.mp3")} trimBefore={3} volume={0.22} />
      </Sequence>

      {/* SFX: Verified chime at Scene 5 start */}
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
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Top Bar shown during Babak 1 & Babak 2 */}
        {!isOutro && <BrandHeader signalColor={headerDotColor} />}

        {/* 3 Full-Screen Acts */}
        <div style={{ flex: 1, position: "relative" }}>
          {frame <= ACT2_START_FRAME + 2 && (
            <Babak1BuiltToday frame={frame} fps={fps} />
          )}

          {frame >= ACT2_START_FRAME - 6 && frame <= OUTRO_START_FRAME + 2 && (
            <Babak2Roadmap frame={frame} fps={fps} />
          )}

          {frame >= OUTRO_START_FRAME - 6 && (
            <Babak3Outro frame={frame} fps={fps} />
          )}
        </div>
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
