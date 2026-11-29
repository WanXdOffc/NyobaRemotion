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
import { SUBTITLES_SCENE4 } from "../config/data";
import { BrandHeader } from "../components/BrandHeader";
import { PhoneMockup } from "../components/PhoneMockup";
import { BrowserMockup } from "../components/BrowserMockup";
import { SubtitleOverlay } from "../components/SubtitleOverlay";

// ─── Midnight-Navy Palette ───────────────────────────────────
const BG = "#0B1120";
const CARD_BG = "#111B2E";
const CARD_BORDER = "rgba(148, 163, 184, 0.16)";

const TEXT_PRIMARY = "#F8FAFC";
const TEXT_SECONDARY = "#CBD5E1";
const TEXT_MUTED = "#94A3B8";
const TEXT_DIM = "#64748B";

const BLUE = "#3B82F6";
const CYAN = "#38BDF8";
const RED = "#EF4444";
const EMERALD = "#10B981";
const AMBER = "#F59E0B";

const FONT_SANS = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";
const FONT_MONO =
  "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

// ─── Scene Timing & Exact Audio-Synced Step Boundaries ───────
// SCENE_FRAMES.scene4 = 1161 frames (38.67s @ 30fps)
//   Step 1 (0..176):    0.00s –  5.87s (~15.2%)
//   Step 2 (176..486):  5.87s – 16.20s (~26.7%)
//   Step 3 (486..705): 16.20s – 23.50s (~18.9%)
//   Step 4 (705..1161):23.50s – 38.67s (~39.3%)
const SCENE4_TOTAL_FRAMES = SCENE_FRAMES.scene4;
const STEP1_END = 176;
const STEP2_END = 486;
const STEP3_END = 705;

// Step 3 Verified trigger frame: 60% into Step 3 (219 * 0.6 = 131 -> global 617)
const STEP3_VERIFIED_LOCAL_FRAME = Math.round((STEP3_END - STEP2_END) * 0.6);
const STEP3_VERIFIED_GLOBAL_FRAME = STEP2_END + STEP3_VERIFIED_LOCAL_FRAME;

const CROSS_FADE = 6;
const FADE_IN_FRAMES = 6;
const FADE_OUT_FRAMES = 6;
const SAFE_BOTTOM_PX = 160;

const STEPS = [
  { id: 1, label: "01 Activate" },
  { id: 2, label: "02 Detect & 10s Cancel" },
  { id: 3, label: "03 Linmas Verify" },
  { id: 4, label: "04 500m Routing" },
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

/** Smooth cross-fade envelope for any [start, end] window */
function stepEnvelope(
  frame: number,
  start: number,
  end: number,
  isFirst = false,
  isLast = false
): number {
  const fadeIn = isFirst
    ? 1
    : interpolate(frame, [start, start + CROSS_FADE], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });

  const fadeOut = isLast
    ? 1
    : interpolate(frame, [end - CROSS_FADE, end], [1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });

  return Math.min(fadeIn, fadeOut);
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

// ─── 4-Step Horizontal Stepper ───────────────────────────────
const FlowStepper: React.FC<{ activeStep: number; isAlertPhase: boolean }> = ({
  activeStep,
  isAlertPhase,
}) => {
  return (
    <div
      style={{
        padding: "16px 88px 0 88px",
        display: "grid",
        gridTemplateColumns: "repeat(4, 1fr)",
        gap: 20,
        flexShrink: 0,
      }}
    >
      {STEPS.map((step) => {
        const isDone = step.id < activeStep;
        const isActive = step.id === activeStep;

        const accentColor = isDone
          ? EMERALD
          : isActive
            ? isAlertPhase
              ? RED
              : BLUE
            : "rgba(148, 163, 184, 0.14)";

        const textColor = isActive
          ? TEXT_PRIMARY
          : isDone
            ? EMERALD
            : TEXT_DIM;

        return (
          <div
            key={step.id}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <span
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: 13.5,
                  fontWeight: isActive ? 700 : 500,
                  color: textColor,
                  letterSpacing: "0.05em",
                }}
              >
                {isDone ? `✓ ${step.label}` : step.label}
              </span>
            </div>

            <div
              style={{
                height: 2.5,
                width: "100%",
                backgroundColor: accentColor,
                borderRadius: 2,
              }}
            />
          </div>
        );
      })}
    </div>
  );
};

// ─── STEP 1: Activate & Night Walk ───────────────────────────
const Step1Activate: React.FC<{ frame: number; fps: number }> = ({
  frame,
  fps,
}) => {
  const envOpacity = stepEnvelope(frame, 0, STEP1_END, true, false);
  const driftScale = interpolate(frame, [0, STEP1_END], [1.0, 1.022], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const leftSpring = snappySpring(frame, 3, fps);
  const phone1Spring = snappySpring(frame, 8, fps);
  const phone2Spring = snappySpring(frame, 14, fps);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        padding: "0 88px",
        display: "flex",
        alignItems: "center",
        gap: 56,
        opacity: envOpacity,
        transform: `scale(${driftScale})`,
        transformOrigin: "center center",
        willChange: "transform, opacity",
      }}
    >
      {/* Left Column: Explanation */}
      <div
        style={{
          flex: 42,
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          opacity: interpolate(leftSpring, [0, 1], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          transform: `translateY(${interpolate(leftSpring, [0, 1], [18, 0])}px) scale(${interpolate(leftSpring, [0, 1], [0.98, 1.0])})`,
          willChange: "transform, opacity",
        }}
      >
        <span
          style={{
            fontFamily: FONT_MONO,
            fontSize: 14,
            fontWeight: 600,
            color: BLUE,
            letterSpacing: "0.1em",
          }}
        >
          01&nbsp;&nbsp;/&nbsp;&nbsp;ACTIVATION
        </span>

        <h2
          style={{
            margin: "14px 0 0 0",
            fontFamily: FONT_SANS,
            fontSize: 44,
            fontWeight: 700,
            color: TEXT_PRIMARY,
            letterSpacing: "-0.025em",
            lineHeight: 1.18,
          }}
        >
          Hands-Free Night Walk or Manual SOS
        </h2>

        <div
          style={{
            marginTop: 22,
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <div
            style={{
              fontFamily: FONT_SANS,
              fontSize: 18,
              color: TEXT_SECONDARY,
              lineHeight: 1.5,
              borderLeft: `2px solid ${BLUE}`,
              paddingLeft: 16,
            }}
          >
            Start passive <strong style={{ color: TEXT_PRIMARY }}>Night Walk Mode</strong> before walking through quiet streets.
          </div>
          <div
            style={{
              fontFamily: FONT_SANS,
              fontSize: 18,
              color: TEXT_SECONDARY,
              lineHeight: 1.5,
              borderLeft: `2px solid ${RED}`,
              paddingLeft: 16,
            }}
          >
            Or hold the <strong style={{ color: TEXT_PRIMARY }}>Manual SOS</strong> button for 3 seconds for immediate dispatch.
          </div>
        </div>

        {/* Monospace Mockup Tag */}
        <div
          style={{
            marginTop: 28,
            border: "1px solid rgba(148, 163, 184, 0.28)",
            borderRadius: 4,
            padding: "5px 12px",
            fontFamily: FONT_MONO,
            fontSize: 12,
            fontWeight: 500,
            color: TEXT_MUTED,
            letterSpacing: "0.08em",
          }}
        >
          FIGMA UI MOCKUP
        </div>
      </div>

      {/* Right Column: Two PhoneMockups side-by-side */}
      <div
        style={{
          flex: 58,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: 34,
        }}
      >
        <div
          style={{
            opacity: interpolate(phone1Spring, [0, 1], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            transform: `translateY(${interpolate(phone1Spring, [0, 1], [18, 0])}px) scale(${interpolate(phone1Spring, [0, 1], [0.98, 1.0])})`,
            willChange: "transform, opacity",
          }}
        >
          <PhoneMockup
            src="demo/figma_home.png"
            width={274}
            height={590}
            label="STANDBY & SOS"
          />
        </div>

        <div
          style={{
            opacity: interpolate(phone2Spring, [0, 1], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            transform: `translateY(${interpolate(phone2Spring, [0, 1], [18, 0])}px) scale(${interpolate(phone2Spring, [0, 1], [0.98, 1.0])})`,
            willChange: "transform, opacity",
          }}
        >
          <PhoneMockup
            src="demo/figma_nightwalk.png"
            width={274}
            height={590}
            label="NIGHT WALK ACTIVE"
            borderColor="#3B82F6"
          />
        </div>
      </div>
    </div>
  );
};

// ─── STEP 2: On-Device Detection & 10s Cancel Window ─────────
const Step2DetectCancel: React.FC<{ frame: number; fps: number }> = ({
  frame,
  fps,
}) => {
  const localFrame = Math.max(0, frame - STEP1_END);
  const stepDuration = STEP2_END - STEP1_END; // 310 frames
  const envOpacity = stepEnvelope(frame, STEP1_END, STEP2_END, false, false);
  const driftScale = interpolate(
    frame,
    [STEP1_END, STEP2_END],
    [1.0, 1.022],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const phoneSpring = snappySpring(localFrame, 2, fps);
  const panelSpring = snappySpring(localFrame, 6, fps);

  // Soft pulsing red urgency border via Math.sin(frame * 0.25)
  const pulseAlpha = interpolate(
    Math.sin(localFrame * 0.25),
    [-1, 1],
    [0.35, 0.95]
  );
  const pulsingRedBorder = `rgba(239, 68, 68, ${pulseAlpha})`;

  // Smooth cross-fade between detection and countdown screen halfway through Step 2
  const screenTransition = interpolate(
    localFrame,
    [stepDuration * 0.42, stepDuration * 0.52],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // SVG Circular 10s Countdown
  const countdownStart = Math.round(stepDuration * 0.35);
  const countdownEnd = stepDuration - 14;
  const countdownProgress = interpolate(
    localFrame,
    [countdownStart, countdownEnd],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const secondsRemaining = Math.ceil(countdownProgress * 10);

  const radius = 68;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - countdownProgress);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        padding: "0 88px",
        display: "flex",
        alignItems: "center",
        gap: 64,
        opacity: envOpacity,
        transform: `scale(${driftScale})`,
        transformOrigin: "center center",
        willChange: "transform, opacity",
      }}
    >
      {/* Left Column: Large PhoneMockup with pulsing red urgency border */}
      <div
        style={{
          flex: 42,
          display: "flex",
          justifyContent: "center",
          opacity: interpolate(phoneSpring, [0, 1], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          transform: `translateY(${interpolate(phoneSpring, [0, 1], [18, 0])}px) scale(${interpolate(phoneSpring, [0, 1], [0.98, 1.0])})`,
          willChange: "transform, opacity",
        }}
      >
        <PhoneMockup
          src="demo/figma_detection.png"
          secondarySrc="demo/figma_countdown.png"
          secondaryOpacity={screenTransition}
          width={296}
          height={636}
          objectFit="contain"
          borderColor={pulsingRedBorder}
          label="FIGMA UI MOCKUP"
        />
      </div>

      {/* Right Column: Technical Panel + SVG 10s Countdown */}
      <div
        style={{
          flex: 58,
          opacity: interpolate(panelSpring, [0, 1], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          transform: `translateY(${interpolate(panelSpring, [0, 1], [18, 0])}px) scale(${interpolate(panelSpring, [0, 1], [0.98, 1.0])})`,
          willChange: "transform, opacity",
        }}
      >
        <div
          style={{
            position: "relative",
            overflow: "hidden",
            backgroundColor: CARD_BG,
            border: `1px solid ${CARD_BORDER}`,
            borderRadius: 12,
            padding: "36px 40px",
          }}
        >
          {/* Top Red Accent */}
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
              fontSize: 14,
              fontWeight: 600,
              color: RED,
              letterSpacing: "0.1em",
            }}
          >
            02&nbsp;&nbsp;/&nbsp;&nbsp;PASSIVE ACOUSTIC TRIGGER
          </div>

          <h2
            style={{
              margin: "12px 0 0 0",
              fontFamily: FONT_SANS,
              fontSize: 34,
              fontWeight: 700,
              color: TEXT_PRIMARY,
              letterSpacing: "-0.02em",
            }}
          >
            On-Device Detection &amp; 10s Cancel Window
          </h2>

          {/* Countdown Ring + Technical Specs */}
          <div
            style={{
              marginTop: 28,
              display: "flex",
              alignItems: "center",
              gap: 36,
            }}
          >
            {/* Circular SVG Countdown */}
            <div
              style={{
                position: "relative",
                width: 170,
                height: 170,
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg
                width={170}
                height={170}
                viewBox="0 0 170 170"
                style={{ transform: "rotate(-90deg)" }}
              >
                <circle
                  cx={85}
                  cy={85}
                  r={radius}
                  fill="none"
                  stroke="#1E293B"
                  strokeWidth={10}
                />
                <circle
                  cx={85}
                  cy={85}
                  r={radius}
                  fill="none"
                  stroke={RED}
                  strokeWidth={10}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                />
              </svg>

              {/* Center numeric readout */}
              <div
                style={{
                  position: "absolute",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                }}
              >
                <span
                  style={{
                    fontFamily: FONT_SANS,
                    fontSize: 44,
                    fontWeight: 700,
                    color: TEXT_PRIMARY,
                    fontVariantNumeric: "tabular-nums",
                    lineHeight: 1,
                  }}
                >
                  {secondsRemaining}s
                </span>
                <span
                  style={{
                    marginTop: 4,
                    fontFamily: FONT_MONO,
                    fontSize: 11,
                    fontWeight: 500,
                    color: TEXT_MUTED,
                    letterSpacing: "0.08em",
                  }}
                >
                  CANCEL WINDOW
                </span>
              </div>
            </div>

            {/* Specs */}
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <div
                  style={{
                    fontFamily: FONT_SANS,
                    fontSize: 21,
                    fontWeight: 600,
                    color: TEXT_PRIMARY,
                  }}
                >
                  On-Device TFLite YAMNet (Scream / Crash)
                </div>
                <div
                  style={{
                    marginTop: 6,
                    fontFamily: FONT_SANS,
                    fontSize: 17,
                    color: TEXT_SECONDARY,
                    lineHeight: 1.45,
                  }}
                >
                  10-second vibration window prevents false alarms before any GPS data leaves the phone.
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  gap: 20,
                  paddingTop: 12,
                  borderTop: `1px solid rgba(148, 163, 184, 0.14)`,
                  fontFamily: FONT_MONO,
                  fontSize: 13.5,
                  color: CYAN,
                }}
              >
                <span>94% AI CONFIDENCE</span>
                <span style={{ color: TEXT_DIM }}>•</span>
                <span>88.4 dB PEAK</span>
                <span style={{ color: TEXT_DIM }}>•</span>
                <span style={{ color: EMERALD }}>0 AUDIO UPLOADED</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── STEP 3: Encrypted GPS & Linmas Verification ─────────────
const Step3LinmasVerify: React.FC<{ frame: number; fps: number }> = ({
  frame,
  fps,
}) => {
  const localFrame = Math.max(0, frame - STEP2_END);
  const stepDuration = STEP3_END - STEP2_END; // 219 frames
  const envOpacity = stepEnvelope(frame, STEP2_END, STEP3_END, false, false);
  const driftScale = interpolate(
    frame,
    [STEP2_END, STEP3_END],
    [1.0, 1.022],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const leftSpring = snappySpring(localFrame, 2, fps);
  const browserSpring = snappySpring(localFrame, 6, fps);

  // Alert state -> Verified state at STEP3_VERIFIED_LOCAL_FRAME (131)
  const isVerified = localFrame >= STEP3_VERIFIED_LOCAL_FRAME;

  // Deterministic urgency pulse on browser border + alert badge
  const pulseAlpha = interpolate(
    Math.sin(localFrame * 0.25),
    [-1, 1],
    [0.35, 0.95]
  );
  const blinkOpacity = interpolate(
    Math.sin(localFrame * 0.38),
    [-1, 1],
    [0.45, 1.0]
  );

  // Pop scale on VERIFIED transition: 1.0 -> 1.06 -> 1.0
  const verifiedElapsed = Math.max(0, localFrame - STEP3_VERIFIED_LOCAL_FRAME);
  const badgePopScale = isVerified
    ? interpolate(verifiedElapsed, [0, 5, 13], [1.0, 1.06, 1.0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 1.0;
  const browserBorderColor = isVerified
    ? EMERALD
    : `rgba(239, 68, 68, ${pulseAlpha})`;

  // Streaming data flow along Supabase Realtime + Encrypted GPS arrow
  const flowPhase1 = (localFrame % 45) / 45;
  const flowPhase2 = ((localFrame + 22) % 45) / 45;
  const packetX1 = interpolate(flowPhase1, [0, 1], [6, 126]);
  const packetX2 = interpolate(flowPhase2, [0, 1], [6, 126]);
  const packetAlpha1 = interpolate(flowPhase1, [0, 0.15, 0.85, 1], [0, 1, 1, 0]);
  const packetAlpha2 = interpolate(flowPhase2, [0, 0.15, 0.85, 1], [0, 1, 1, 0]);
  const dashOffset = -(localFrame * 1.0);

  // Subtle vertical pan on tall 992x2466 Linmas dashboard
  const scrollY = interpolate(
    localFrame,
    [16, stepDuration - 20],
    [0, 175],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const statusBadge = isVerified ? (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        backgroundColor: "rgba(16, 185, 129, 0.14)",
        border: "1px solid rgba(16, 185, 129, 0.45)",
        borderRadius: 4,
        padding: "3px 10px",
        transform: `scale(${badgePopScale})`,
        willChange: "transform",
      }}
    >
      <span
        style={{
          fontFamily: FONT_MONO,
          fontSize: 12,
          fontWeight: 700,
          color: EMERALD,
          letterSpacing: "0.06em",
        }}
      >
        ✓ VERIFIED BY LINMAS
      </span>
    </div>
  ) : (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 7,
        backgroundColor: "rgba(239, 68, 68, 0.16)",
        border: "1px solid rgba(239, 68, 68, 0.45)",
        borderRadius: 4,
        padding: "3px 10px",
        opacity: blinkOpacity,
      }}
    >
      <div
        style={{
          width: 7,
          height: 7,
          borderRadius: "50%",
          backgroundColor: RED,
        }}
      />
      <span
        style={{
          fontFamily: FONT_MONO,
          fontSize: 12,
          fontWeight: 700,
          color: RED,
          letterSpacing: "0.06em",
        }}
      >
        LIVE INCIDENT ALERT
      </span>
    </div>
  );

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        padding: "0 88px",
        display: "flex",
        alignItems: "center",
        gap: 28,
        opacity: envOpacity,
        transform: `scale(${driftScale})`,
        transformOrigin: "center center",
        willChange: "transform, opacity",
      }}
    >
      {/* Left (~26%): Compact PhoneMockup + Streaming Data Arrow */}
      <div
        style={{
          flex: "0 0 26%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          opacity: interpolate(leftSpring, [0, 1], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          transform: `translateY(${interpolate(leftSpring, [0, 1], [18, 0])}px) scale(${interpolate(leftSpring, [0, 1], [0.98, 1.0])})`,
          willChange: "transform, opacity",
        }}
      >
        <PhoneMockup
          src="demo/figma_sent.png"
          width={224}
          height={484}
          label="SIGNAL SENT"
          borderColor={BLUE}
        />

        {/* Animated Data Flow Connector pointing into Browser */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 8,
          }}
        >
          <span
            style={{
              fontFamily: FONT_MONO,
              fontSize: 11.5,
              fontWeight: 600,
              color: CYAN,
              textAlign: "center",
              lineHeight: 1.35,
              letterSpacing: "0.04em",
            }}
          >
            Supabase Realtime + Encrypted GPS
          </span>
          <svg width="100%" height={22} viewBox="0 0 140 22">
            {/* Base track */}
            <line
              x1={4}
              y1={11}
              x2={126}
              y2={11}
              stroke="rgba(56, 189, 248, 0.25)"
              strokeWidth={2}
            />
            {/* Animated dashed flow */}
            <line
              x1={4}
              y1={11}
              x2={126}
              y2={11}
              stroke={CYAN}
              strokeWidth={2}
              strokeDasharray="6 8"
              strokeDashoffset={dashOffset}
            />
            {/* Streaming light packets */}
            <circle
              cx={packetX1}
              cy={11}
              r={3.5}
              fill={CYAN}
              opacity={packetAlpha1}
            />
            <circle
              cx={packetX2}
              cy={11}
              r={3}
              fill={TEXT_PRIMARY}
              opacity={packetAlpha2 * 0.9}
            />
            {/* Arrowhead */}
            <polyline
              points="120,5 130,11 120,17"
              fill="none"
              stroke={CYAN}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      {/* Right (~74%): Large BrowserMockup with pulsing red -> emerald border */}
      <div
        style={{
          flex: 1,
          opacity: interpolate(browserSpring, [0, 1], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          transform: `translateY(${interpolate(browserSpring, [0, 1], [18, 0])}px) scale(${interpolate(browserSpring, [0, 1], [0.98, 1.0])})`,
          willChange: "transform, opacity",
        }}
      >
        <BrowserMockup
          src="demo/figma_linmas.png"
          url="linmas.aurasafe.app/verification"
          height={615}
          scrollY={scrollY}
          statusBadge={statusBadge}
          borderColor={browserBorderColor}
          label="FIGMA UI MOCKUP  •  LINMAS VERIFICATION CENTER"
        />
      </div>
    </div>
  );
};

// ─── STEP 4: PostGIS 500m Spatial Query & Safe Community Alert ─
const Step4PostgisAlert: React.FC<{ frame: number; fps: number }> = ({
  frame,
  fps,
}) => {
  const localFrame = Math.max(0, frame - STEP3_END);
  const envOpacity = stepEnvelope(
    frame,
    STEP3_END,
    SCENE4_TOTAL_FRAMES,
    false,
    true
  );
  const driftScale = interpolate(
    frame,
    [STEP3_END, SCENE4_TOTAL_FRAMES],
    [1.0, 1.022],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const leftSpring = snappySpring(localFrame, 2, fps);
  const rightSpring = snappySpring(localFrame, 8, fps);

  // Expanding radar ring cycle every 60 frames (2s)
  const radarCycle = (localFrame % 60) / 60;
  const ringScale = interpolate(radarCycle, [0, 1], [0.15, 1.0]);
  const ringOpacity = interpolate(radarCycle, [0, 0.7, 1], [0.75, 0.35, 0]);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        padding: "0 88px",
        display: "flex",
        alignItems: "center",
        gap: 44,
        opacity: envOpacity,
        transform: `scale(${driftScale})`,
        transformOrigin: "center center",
        willChange: "transform, opacity",
      }}
    >
      {/* Left (~56%): Actual PostGIS Proof + 500m SVG Radar */}
      <div
        style={{
          flex: 56,
          display: "flex",
          flexDirection: "column",
          opacity: interpolate(leftSpring, [0, 1], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          transform: `translateY(${interpolate(leftSpring, [0, 1], [18, 0])}px) scale(${interpolate(leftSpring, [0, 1], [0.98, 1.0])})`,
          willChange: "transform, opacity",
        }}
      >
        <div
          style={{
            fontFamily: FONT_MONO,
            fontSize: 13.5,
            fontWeight: 600,
            color: EMERALD,
            letterSpacing: "0.1em",
            marginBottom: 10,
          }}
        >
          ACTUAL EARLY TEST&nbsp;&nbsp;•&nbsp;&nbsp;SUPABASE POSTGIS
        </div>

        {/* PostGIS Screenshot Card */}
        <div
          style={{
            backgroundColor: CARD_BG,
            border: `1px solid rgba(16, 185, 129, 0.35)`,
            borderRadius: 10,
            padding: 14,
            display: "flex",
            alignItems: "center",
            gap: 20,
          }}
        >
          {/* Crisp uncropped screenshot (556x460 native) */}
          <div
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: 6,
              overflow: "hidden",
              border: "1px solid rgba(148, 163, 184, 0.25)",
              flexShrink: 0,
            }}
          >
            <Img
              src={staticFile("demo/postgis_result.jpg")}
              style={{
                width: 445,
                height: 368,
                objectFit: "contain",
                display: "block",
              }}
            />
          </div>

          {/* Spatial Query Readout alongside screenshot */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 14,
              minWidth: 0,
            }}
          >
            <div
              style={{
                fontFamily: FONT_MONO,
                fontSize: 12,
                color: TEXT_MUTED,
                letterSpacing: "0.08em",
              }}
            >
              EXECUTED RPC QUERY
            </div>
            <div
              style={{
                backgroundColor: BG,
                border: `1px solid ${CARD_BORDER}`,
                borderRadius: 6,
                padding: "10px 12px",
                fontFamily: FONT_MONO,
                fontSize: 13,
                color: CYAN,
                lineHeight: 1.45,
              }}
            >
              get_nearby_citizens(
              <br />
              &nbsp;&nbsp;-8.1125, 115.0885, 500
              <br />)
            </div>

            <div
              style={{
                backgroundColor: "rgba(16, 185, 129, 0.1)",
                borderLeft: `3px solid ${EMERALD}`,
                borderRadius: 6,
                padding: "12px 14px",
              }}
            >
              <div
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: 11.5,
                  color: EMERALD,
                  letterSpacing: "0.08em",
                }}
              >
                RETURNED DISTANCE
              </div>
              <div
                style={{
                  marginTop: 4,
                  fontFamily: FONT_SANS,
                  fontSize: 34,
                  fontWeight: 700,
                  color: TEXT_PRIMARY,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                70.72m
              </div>
            </div>
          </div>
        </div>

        {/* Minimalist 500m SVG Radar Card */}
        <div
          style={{
            marginTop: 16,
            backgroundColor: CARD_BG,
            border: `1px solid ${CARD_BORDER}`,
            borderRadius: 10,
            padding: "14px 24px",
            display: "flex",
            alignItems: "center",
            gap: 28,
          }}
        >
          {/* Radar Visualization (170x170) */}
          <div
            style={{
              position: "relative",
              width: 170,
              height: 170,
              flexShrink: 0,
            }}
          >
            {/* Expanding Radar Pulse Ring (GPU transform: scale) */}
            <div
              style={{
                position: "absolute",
                inset: 5,
                borderRadius: "50%",
                border: `2px solid ${BLUE}`,
                transform: `scale(${ringScale})`,
                opacity: ringOpacity,
                willChange: "transform, opacity",
              }}
            />

            <svg width={170} height={170} viewBox="0 0 170 170">
              {/* 3 Concentric Rings */}
              <circle
                cx={85}
                cy={85}
                r={26}
                fill="none"
                stroke="#1E293B"
                strokeWidth={1.5}
              />
              <circle
                cx={85}
                cy={85}
                r={53}
                fill="none"
                stroke="#1E293B"
                strokeWidth={1.5}
              />
              <circle
                cx={85}
                cy={85}
                r={80}
                fill="none"
                stroke="#334155"
                strokeWidth={1.5}
                strokeDasharray="4 4"
              />

              {/* Crosshair */}
              <line x1={85} y1={5} x2={85} y2={165} stroke="#1E293B" strokeWidth={1} />
              <line x1={5} y1={85} x2={165} y2={85} stroke="#1E293B" strokeWidth={1} />

              {/* Distance line between Incident and Citizen */}
              <line
                x1={85}
                y1={85}
                x2={104}
                y2={74}
                stroke={CYAN}
                strokeWidth={1.5}
                strokeDasharray="2 2"
              />

              {/* Incident Center Red Dot */}
              <circle cx={85} cy={85} r={6} fill={RED} />

              {/* Citizen Blue Dot (~70.72m within 500m radius) */}
              <circle cx={104} cy={74} r={5.5} fill={BLUE} stroke={TEXT_PRIMARY} strokeWidth={1.5} />
            </svg>
          </div>

          {/* Radar Legend */}
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div
              style={{
                fontFamily: FONT_MONO,
                fontSize: 13,
                fontWeight: 600,
                color: TEXT_PRIMARY,
                letterSpacing: "0.06em",
              }}
            >
              500m GEOFENCE SPATIAL DISPATCH
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 10, height: 10, borderRadius: "50%", backgroundColor: RED }} />
              <span style={{ fontFamily: FONT_SANS, fontSize: 15.5, color: TEXT_SECONDARY }}>
                Verified Incident Origin
              </span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 10, height: 10, borderRadius: "50%", backgroundColor: BLUE }} />
              <span style={{ fontFamily: FONT_SANS, fontSize: 15.5, color: TEXT_PRIMARY, fontWeight: 600 }}>
                Citizen • 70.72m <span style={{ color: EMERALD }}>(within 500m)</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Right (~44%): Nearby Citizen Phone + Safety Protocol Callout */}
      <div
        style={{
          flex: 44,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 14,
          opacity: interpolate(rightSpring, [0, 1], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          transform: `translateY(${interpolate(rightSpring, [0, 1], [18, 0])}px) scale(${interpolate(rightSpring, [0, 1], [0.98, 1.0])})`,
          willChange: "transform, opacity",
        }}
      >
        <PhoneMockup
          src="demo/figma_nearby.png"
          width={248}
          height={530}
          label="FIGMA UI MOCKUP  •  NEARBY ALERT"
          borderColor={EMERALD}
        />

        {/* Compact Safety Callout Card */}
        <div
          style={{
            width: "100%",
            boxSizing: "border-box",
            backgroundColor: CARD_BG,
            border: `1px solid ${CARD_BORDER}`,
            borderLeft: `4px solid ${AMBER}`,
            borderRadius: 8,
            padding: "12px 18px",
          }}
        >
          <span
            style={{
              fontFamily: FONT_SANS,
              fontSize: 15.5,
              fontWeight: 500,
              color: TEXT_PRIMARY,
              lineHeight: 1.4,
            }}
          >
            <strong style={{ color: AMBER }}>Safe Community Aid:</strong> Act as witness or provide first aid — never confront perpetrators.
          </span>
        </div>
      </div>
    </div>
  );
};

// ─── Scene4UserFlow ──────────────────────────────────────────
export const Scene4UserFlow: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  const sceneOpacity = interpolate(frame, [0, FADE_IN_FRAMES], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const fadeOutOpacity = interpolate(
    frame,
    [SCENE4_TOTAL_FRAMES - FADE_OUT_FRAMES, SCENE4_TOTAL_FRAMES - 1],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Determine active step (1–4)
  const activeStep =
    frame < STEP1_END
      ? 1
      : frame < STEP2_END
        ? 2
        : frame < STEP3_END
          ? 3
          : 4;

  // Stepper & BrandHeader dot switch to Red during detection/alert phase
  const isAlertPhase =
    activeStep === 2 ||
    (activeStep === 3 && frame - STEP2_END < STEP3_VERIFIED_LOCAL_FRAME);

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
      <Audio src={staticFile("audio/04_flow_prototype.mp3")} volume={1.0} />

      {/* SFX: Whoosh on Scene start and every Step transition (1->2->3->4) */}
      <Sequence durationInFrames={32}>
        <Audio src={staticFile("SFX/woosh.mp3")} trimBefore={3} volume={0.22} />
      </Sequence>
      <Sequence from={STEP1_END} durationInFrames={32}>
        <Audio src={staticFile("SFX/woosh.mp3")} trimBefore={3} volume={0.22} />
      </Sequence>
      <Sequence from={STEP2_END} durationInFrames={32}>
        <Audio src={staticFile("SFX/woosh.mp3")} trimBefore={3} volume={0.22} />
      </Sequence>
      <Sequence from={STEP3_END} durationInFrames={32}>
        <Audio src={staticFile("SFX/woosh.mp3")} trimBefore={3} volume={0.22} />
      </Sequence>

      {/* SFX: Alert chime at start of Step 2 (10s countdown) & Step 3 (Live Incident Alert) */}
      <Sequence from={STEP1_END} durationInFrames={45}>
        <Audio src={staticFile("SFX/alert.mp3")} volume={0.22} />
      </Sequence>
      <Sequence from={STEP2_END} durationInFrames={45}>
        <Audio src={staticFile("SFX/alert.mp3")} volume={0.22} />
      </Sequence>

      {/* SFX: Verified chime when status flips to VERIFIED BY LINMAS */}
      <Sequence from={STEP3_VERIFIED_GLOBAL_FRAME} durationInFrames={25}>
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
        {/* Top Header & Stepper stay rock solid outside step drift */}
        <BrandHeader signalColor={isAlertPhase ? RED : BLUE} />

        <FlowStepper activeStep={activeStep} isAlertPhase={isAlertPhase} />

        {/* Step Work Area */}
        <div style={{ flex: 1, position: "relative" }}>
          {frame <= STEP1_END + CROSS_FADE && (
            <Step1Activate frame={frame} fps={fps} />
          )}

          {frame >= STEP1_END - CROSS_FADE && frame <= STEP2_END + CROSS_FADE && (
            <Step2DetectCancel frame={frame} fps={fps} />
          )}

          {frame >= STEP2_END - CROSS_FADE && frame <= STEP3_END + CROSS_FADE && (
            <Step3LinmasVerify frame={frame} fps={fps} />
          )}

          {frame >= STEP3_END - CROSS_FADE && (
            <Step4PostgisAlert frame={frame} fps={fps} />
          )}
        </div>
      </div>

      {/* Subtitles (rock solid) */}
      <SubtitleOverlay subtitles={SUBTITLES_SCENE4} fps={fps} />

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
